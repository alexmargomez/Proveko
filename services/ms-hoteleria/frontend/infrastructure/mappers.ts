import type {
  GuestOption,
  HotelLookups,
  HotelRoom,
  HotelSnapshot,
  RoomCharge,
  StayHistoryRecord,
} from '../domain/models';

export interface RawRoomChargeDto {
  readonly id?: string;
  readonly checkInCode?: string;
  readonly concept?: string;
  readonly amount?: number;
  readonly date?: string;
}

export interface RawHotelRoomDto {
  readonly id?: string;
  readonly roomNumber?: string;
  readonly roomType?: string;
  readonly floor?: string;
  readonly nightlyRate?: number;
  readonly status?: string;
  readonly checkInCode?: string;
  readonly guestId?: string;
  readonly guestName?: string;
  readonly guestDoc?: string;
  readonly checkInDate?: string;
  readonly nights?: number;
  readonly extrasTotal?: number;
  readonly charges?: RawRoomChargeDto[];
}

export interface RawGuestOptionDto {
  readonly id?: string;
  readonly name?: string;
  readonly nit?: string;
  readonly phone?: string;
}

export interface RawStayHistoryDto {
  readonly id?: string;
  readonly checkInCode?: string;
  readonly roomId?: string;
  readonly roomNumber?: string;
  readonly roomType?: string;
  readonly floor?: string;
  readonly guestId?: string;
  readonly guestName?: string;
  readonly guestDoc?: string;
  readonly checkInDate?: string;
  readonly checkOutAt?: string;
  readonly nights?: number;
  readonly nightlyRate?: number;
  readonly lodgingTotal?: number;
  readonly extrasTotal?: number;
  readonly grandTotal?: number;
  readonly invoiceNumber?: string;
  readonly charges?: RawRoomChargeDto[];
}

export interface RawHotelStateDto {
  readonly ok?: boolean;
  readonly nextCheckInCode?: string;
  readonly rooms?: RawHotelRoomDto[];
  readonly stayHistory?: RawStayHistoryDto[];
}

export interface RawHotelLookupsDto {
  readonly ok?: boolean;
  readonly customers?: RawGuestOptionDto[];
}

export function mapRoomCharge(raw: RawRoomChargeDto): RoomCharge {
  return {
    id: String(raw.id || ''),
    checkInCode: String(raw.checkInCode || ''),
    concept: String(raw.concept || ''),
    amount: Number(raw.amount || 0),
    date: String(raw.date || ''),
  };
}

export function mapHotelRoom(raw: RawHotelRoomDto): HotelRoom {
  return {
    id: String(raw.id || ''),
    roomNumber: String(raw.roomNumber || ''),
    roomType: String(raw.roomType || ''),
    floor: String(raw.floor || ''),
    nightlyRate: Number(raw.nightlyRate || 0),
    status: String(raw.status || ''),
    checkInCode: String(raw.checkInCode || ''),
    guestId: String(raw.guestId || ''),
    guestName: String(raw.guestName || ''),
    guestDoc: String(raw.guestDoc || ''),
    checkInDate: String(raw.checkInDate || ''),
    nights: Number(raw.nights || 0),
    extrasTotal: Number(raw.extrasTotal || 0),
    charges: Array.isArray(raw.charges) ? raw.charges.map(mapRoomCharge) : [],
  };
}

export function mapGuestOption(raw: RawGuestOptionDto): GuestOption {
  return {
    id: String(raw.id || ''),
    name: String(raw.name || ''),
    nit: String(raw.nit || ''),
    phone: raw.phone ? String(raw.phone) : undefined,
  };
}

export function mapStayHistoryRecord(raw: RawStayHistoryDto): StayHistoryRecord {
  return {
    id: String(raw.id || ''),
    checkInCode: String(raw.checkInCode || ''),
    roomId: String(raw.roomId || ''),
    roomNumber: String(raw.roomNumber || ''),
    roomType: String(raw.roomType || ''),
    floor: String(raw.floor || ''),
    guestId: String(raw.guestId || ''),
    guestName: String(raw.guestName || ''),
    guestDoc: String(raw.guestDoc || ''),
    checkInDate: String(raw.checkInDate || ''),
    checkOutAt: String(raw.checkOutAt || ''),
    nights: Number(raw.nights || 0),
    nightlyRate: Number(raw.nightlyRate || 0),
    lodgingTotal: Number(raw.lodgingTotal || 0),
    extrasTotal: Number(raw.extrasTotal || 0),
    grandTotal: Number(raw.grandTotal || 0),
    invoiceNumber: String(raw.invoiceNumber || ''),
    charges: Array.isArray(raw.charges) ? raw.charges.map(mapRoomCharge) : [],
  };
}

export function mapHotelSnapshot(raw: RawHotelStateDto): HotelSnapshot {
  return {
    nextCheckInCode: raw.nextCheckInCode || 'CHK-406',
    rooms: Array.isArray(raw.rooms) ? raw.rooms.map(mapHotelRoom) : [],
    stayHistory: Array.isArray(raw.stayHistory) ? raw.stayHistory.map(mapStayHistoryRecord) : [],
  };
}

export function mapHotelLookups(raw: RawHotelLookupsDto): HotelLookups {
  return {
    customers: Array.isArray(raw.customers) ? raw.customers.map(mapGuestOption) : [],
  };
}
