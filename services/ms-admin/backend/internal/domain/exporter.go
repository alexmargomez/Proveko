package domain

type CSVTable struct {
	Filename string
	Headers  []string
	Rows     [][]string
}

type JSONObjectTable struct {
	Filename string
	Items    []any
}

type ArchiveExporter interface {
	BuildCSV(headers []string, rows [][]string) ([]byte, error)
	BuildTenantZip(tables []CSVTable, objectTables []JSONObjectTable) ([]byte, int, error)
}
