package exportadapter

import (
	"archive/zip"
	"bytes"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"sort"
	"strings"

	"ms-admin/internal/domain"
)

type CSVZipExporter struct{}

func NewCSVZipExporter() *CSVZipExporter {
	return &CSVZipExporter{}
}

func (e *CSVZipExporter) BuildCSV(headers []string, rows [][]string) ([]byte, error) {
	var buf bytes.Buffer
	buf.Write([]byte{0xEF, 0xBB, 0xBF})
	w := csv.NewWriter(&buf)
	w.Comma = ';'
	if err := w.Write(headers); err != nil {
		return nil, err
	}
	for _, row := range rows {
		if err := w.Write(row); err != nil {
			return nil, err
		}
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func (e *CSVZipExporter) BuildTenantZip(tables []domain.CSVTable, objectTables []domain.JSONObjectTable) ([]byte, int, error) {
	var zipBuf bytes.Buffer
	zw := zip.NewWriter(&zipBuf)
	filesWritten := 0

	for _, tbl := range tables {
		if err := writeCSVEntry(zw, tbl.Filename, tbl.Headers, tbl.Rows); err == nil {
			filesWritten++
		}
	}
	for _, ot := range objectTables {
		if _, err := writeObjectsAsCSV(zw, ot.Filename, ot.Items); err == nil {
			filesWritten++
		}
	}
	if err := zw.Close(); err != nil {
		return nil, filesWritten, err
	}
	return zipBuf.Bytes(), filesWritten, nil
}

func writeCSVEntry(zw *zip.Writer, filename string, headers []string, rows [][]string) error {
	w, err := zw.Create(filename)
	if err != nil {
		return err
	}
	if _, err := w.Write([]byte{0xEF, 0xBB, 0xBF}); err != nil {
		return err
	}
	cw := csv.NewWriter(w)
	cw.Comma = ';'
	if err := cw.Write(headers); err != nil {
		return err
	}
	for _, row := range rows {
		if err := cw.Write(row); err != nil {
			return err
		}
	}
	cw.Flush()
	return cw.Error()
}

func writeObjectsAsCSV(zw *zip.Writer, filename string, items []any) (int, error) {
	colSet := make(map[string]bool)
	objs := make([]map[string]any, 0, len(items))
	for _, raw := range items {
		m, ok := raw.(map[string]any)
		if !ok {
			continue
		}
		objs = append(objs, m)
		for k := range m {
			low := strings.ToLower(k)
			if strings.Contains(low, "password") || strings.Contains(low, "secret") {
				continue
			}
			colSet[k] = true
		}
	}
	headers := make([]string, 0, len(colSet))
	for k := range colSet {
		headers = append(headers, k)
	}
	sort.Strings(headers)
	if len(headers) == 0 {
		return 0, writeCSVEntry(zw, filename, []string{"info"}, [][]string{{"Sin registros"}})
	}
	rows := make([][]string, 0, len(objs))
	for _, obj := range objs {
		row := make([]string, len(headers))
		for i, col := range headers {
			val := obj[col]
			switch typed := val.(type) {
			case map[string]any, []any:
				b, _ := json.Marshal(typed)
				row[i] = string(b)
			default:
				row[i] = formatCell(val)
			}
		}
		rows = append(rows, row)
	}
	return len(rows), writeCSVEntry(zw, filename, headers, rows)
}

func formatCell(v any) string {
	if v == nil {
		return ""
	}
	switch val := v.(type) {
	case string:
		return strings.ReplaceAll(strings.ReplaceAll(val, "\r", " "), "\n", " ")
	case float64:
		if val == float64(int64(val)) {
			return fmt.Sprintf("%d", int64(val))
		}
		return strings.ReplaceAll(fmt.Sprintf("%.2f", val), ".", ",")
	case bool:
		if val {
			return "SI"
		}
		return "NO"
	default:
		return fmt.Sprintf("%v", val)
	}
}
