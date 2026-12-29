package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-hoteleria/internal/domain"
	"ms-hoteleria/internal/platform/apperr"
	"ms-hoteleria/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) CheckIn(ctx context.Context, dbName, idemKey string, in domain.CheckInInput) (domain.HotelRoom, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.HotelRoom{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM hospitality.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "chk:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.HotelRoom
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.HotelRoom{}, err
		}
	}

	rm, err := loadRoomForUpdate(ctx, tx, in.RoomID)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	if rm.Status == domain.RoomStatusOcupada {
		return domain.HotelRoom{}, apperr.Conflict("La habitación seleccionada ya se encuentra ocupada")
	}

	chkCode, err := sequences.NextSQL(ctx, tx, schemaName, "CHK", seqBase(dbName, demoBaseCheckInSeq, baseCheckInSeq))
	if err != nil {
		return domain.HotelRoom{}, err
	}
	if err := rm.ApplyCheckIn(chkCode, in, time.Now()); err != nil {
		return domain.HotelRoom{}, err
	}

	if _, err := tx.Exec(ctx, `DELETE FROM hospitality.room_charges WHERE room_id = $1`, rm.ID); err != nil {
		return domain.HotelRoom{}, err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE hospitality.rooms
		SET status = $1, check_in_code = $2, guest_id = $3, guest_name = $4, guest_doc = $5,
		    check_in_date = $6, nights = $7, extras_total = 0, updated_at = NOW()
		WHERE id = $8
	`, rm.Status, rm.CheckInCode, rm.GuestID, rm.GuestName, rm.GuestDoc, rm.CheckInDate, rm.Nights, rm.ID); err != nil {
		return domain.HotelRoom{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(rm)
		if err != nil {
			return domain.HotelRoom{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO hospitality.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "chk:"+cleanKey, string(raw)); err != nil {
			return domain.HotelRoom{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.HotelRoom{}, err
	}
	return rm, nil
}

func (r *Repository) AddExtraCharge(ctx context.Context, dbName, idemKey, roomID string, in domain.ExtraChargeInput) (domain.HotelRoom, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.HotelRoom{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM hospitality.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "ext:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.HotelRoom
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.HotelRoom{}, err
		}
	}

	rm, err := loadRoomForUpdate(ctx, tx, roomID)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	now := time.Now()
	charge, err := rm.ApplyExtraCharge(in, now)
	if err != nil {
		return domain.HotelRoom{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO hospitality.room_charges (id, room_id, check_in_code, concept, amount, recorded_at)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, charge.ID, rm.ID, charge.CheckInCode, charge.Concept, charge.Amount, now); err != nil {
		return domain.HotelRoom{}, err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE hospitality.rooms
		SET extras_total = $1, updated_at = NOW()
		WHERE id = $2
	`, rm.ExtrasTotal, rm.ID); err != nil {
		return domain.HotelRoom{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(rm)
		if err != nil {
			return domain.HotelRoom{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO hospitality.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "ext:"+cleanKey, string(raw)); err != nil {
			return domain.HotelRoom{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.HotelRoom{}, err
	}
	return rm, nil
}

func (r *Repository) CompleteRoomCheckout(ctx context.Context, dbName, idemKey, roomID, invoiceNumber string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return "", err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM hospitality.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "out:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached struct {
				RoomNumber string `json:"roomNumber"`
			}
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached.RoomNumber, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return "", err
		}
	}

	var matchedID, roomNumber string
	err = tx.QueryRow(ctx, `
		SELECT id, room_number FROM hospitality.rooms
		WHERE id = $1 OR lower(room_number) = lower($1)
		FOR UPDATE
	`, roomID).Scan(&matchedID, &roomNumber)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", apperr.NotFound("Habitación no encontrada")
	}
	if err != nil {
		return "", err
	}

	rm, err := loadRoomForUpdate(ctx, tx, matchedID)
	if err != nil {
		return "", err
	}
	if rm.Status == domain.RoomStatusOcupada || strings.TrimSpace(rm.CheckInCode) != "" || strings.TrimSpace(rm.GuestName) != "" {
		hist := domain.BuildStayHistoryRecord(rm, invoiceNumber, time.Now())
		chRaw, err := json.Marshal(hist.Charges)
		if err != nil {
			return "", err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO hospitality.stay_history (
				id, check_in_code, room_id, room_number, room_type, floor,
				guest_id, guest_name, guest_doc, check_in_date, check_out_at,
				nights, nightly_rate, lodging_total, extras_total, grand_total,
				invoice_number, charges_json
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18::jsonb)
		`,
			hist.ID, hist.CheckInCode, hist.RoomID, hist.RoomNumber, hist.RoomType, hist.Floor,
			hist.GuestID, hist.GuestName, hist.GuestDoc, hist.CheckInDate, hist.CheckOutAt,
			hist.Nights, hist.NightlyRate, hist.LodgingTotal, hist.ExtrasTotal, hist.GrandTotal,
			hist.InvoiceNumber, string(chRaw),
		); err != nil {
			return "", err
		}
	}

	if _, err := tx.Exec(ctx, `DELETE FROM hospitality.room_charges WHERE room_id = $1`, matchedID); err != nil {
		return "", err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE hospitality.rooms
		SET status = $1, check_in_code = '', guest_id = '', guest_name = '', guest_doc = '',
		    check_in_date = '', nights = 0, extras_total = 0, updated_at = NOW()
		WHERE id = $2
	`, domain.RoomStatusDisponible, matchedID); err != nil {
		return "", err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(map[string]string{"roomNumber": roomNumber})
		if err != nil {
			return "", err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO hospitality.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "out:"+cleanKey, string(raw)); err != nil {
			return "", err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return "", err
	}
	return roomNumber, nil
}
