.PHONY: cli build-ui build-go build test audit scaffold

MODULES = ./core/backend ./services/ms-platform/backend ./services/ms-admin/backend ./services/ms-agenda/backend ./services/ms-bascula/backend ./services/ms-caja/backend ./services/ms-clientes/backend ./services/ms-comandas/backend ./services/ms-compras/backend ./services/ms-contabilidad/backend ./services/ms-facturacion/backend ./services/ms-hoteleria/backend ./services/ms-impresiones/backend ./services/ms-inventario/backend ./services/ms-nomina/backend ./services/ms-reportes/backend ./services/ms-taller/backend ./services/ms-taquilla/backend

cli:
	cd tools/proveko-cli && GOWORK=off go build -o ../../proveko ./cmd/proveko

build-ui:
	cd core/frontend-shell && npm ci && npm run build

build-go:
	@for mod in $(MODULES); do \
		echo "[build] $$mod"; \
		(cd $$mod && GOWORK=off CGO_ENABLED=0 go build -trimpath ./...) || exit 1; \
	done

build: cli build-ui build-go

audit: cli
	./proveko audit

test: cli
	@for mod in $(MODULES); do \
		(cd $$mod && GOWORK=off go test -race -count=1 ./...) || exit 1; \
	done
	cd tools/proveko-cli && GOWORK=off go test -race -count=1 ./...
	cd tests && GOWORK=off go test -race -count=1 ./...

scaffold: cli
	./proveko create --microservice new "$(NAME)" --title "$(TITLE)" --icon "$(ICON)"
