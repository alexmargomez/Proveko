package domain

import "strings"

type LayoutSpec struct {
	Variant     string `json:"variant"`
	DisplayName string `json:"displayName"`
	PaperWidth  string `json:"paperWidth"`
	Orientation string `json:"orientation"`
	IsThermal   bool   `json:"isThermal"`
}

func ResolveLayoutVariant(requested, defaultFormat string) string {
	for _, candidate := range []string{strings.ToLower(strings.TrimSpace(requested)), strings.ToLower(strings.TrimSpace(defaultFormat))} {
		switch candidate {
		case FormatCarta, FormatMediaCarta, FormatTirilla80mm, FormatFacturaTaller:
			return candidate
		}
	}
	return FormatCarta
}

func LayoutSpecs() []LayoutSpec {
	return []LayoutSpec{
		{Variant: FormatCarta, DisplayName: "Carta / A4", PaperWidth: "216mm", Orientation: "portrait", IsThermal: false},
		{Variant: FormatMediaCarta, DisplayName: "Media Carta", PaperWidth: "216mm", Orientation: "landscape", IsThermal: false},
		{Variant: FormatTirilla80mm, DisplayName: "Tirilla POS 80mm", PaperWidth: "80mm", Orientation: "portrait", IsThermal: true},
		{Variant: FormatFacturaTaller, DisplayName: "Formato Taller", PaperWidth: "216mm", Orientation: "portrait", IsThermal: false},
	}
}
