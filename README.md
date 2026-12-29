# Proveko

Plataforma empresarial modular construida sobre **Arquitectura Hexagonal (Ports & Adapters)**, topología **Hub-and-Spoke** gobernada por un Gateway central (`core`), comunicación interna **Zero-Trust S2S** firmada con `Ed25519` y aislamiento físico **Database-per-Tenant** en PostgreSQL (`db_<tenant>`).

---

## 1. Arquitectura y Topología del Sistema

La plataforma separa estrictamente el plano de control, la distribución del sistema de diseño, la consola administrativa y los microservicios de negocio:

1. **Gateway Central y Plano de Control (`core/`, puerto `4000`):**
   - Autenticación corporativa con `Argon2id` y soporte TOTP 2FA para personal de plataforma.
   - Aprovisionamiento aislado de bases de datos PostgreSQL por empresa (`CREATE DATABASE`) y control de licenciamiento jerárquico de 4 niveles (`Servicio -> Módulo -> Submódulo -> Funcionalidad`).
   - Enrutamiento Norte-Sur (`/api/v1/{servicio}/*`) y bus Este-Oeste S2S (`/api/v1/s2s/{servicioDestino}/*`), emitiendo pasaportes efímeros firmados con `Ed25519`, audiencia estricta (`aud`) y protección anti-replay de un solo uso (`X-S2S-Hop-Nonce` / `jti`).
   - Registro dinámico de microservicios (`POST /api/v1/gateway/register`), publicación de llave pública (`GET /api/v1/gateway/public-key`) y entrega de la aplicación anfitriona (`core/public/`).

2. **Sistema de Diseño y UI-SDK Remoto (`services/ms-platform/`, puerto `4100`):**
   - Distribuye en tiempo de ejecución vía Gateway el paquete `@platform/ui-sdk` en formato ESM (`/api/v1/platform/ui-sdk.js`), los shims singleton de React (`/api/v1/platform/react-shim.js`, `/api/v1/platform/react-dom-shim.js`, `/api/v1/platform/jsx-runtime-shim.js`), la hoja de estilos responsiva (`/api/v1/platform/theme.css`), las declaraciones TypeScript (`/api/v1/platform/ui-sdk.d.ts`) y el registro de contratos S2S (`/api/v1/platform/contracts`).
   - Provee gestión de pila de modales (`ModalStackManager`), transporte HTTP acotado por servicio (`createScopedTransport`) y anfitrión genérico de capacidades federadas (`CapabilityModalHost`).

3. **Gobierno de Plataforma (`services/ms-admin/`, puerto `4116`):**
   - Consola administrativa multi-empresa con control de acceso por roles y permisos granulares, cuotas, mantenimiento individual, comunicados globales, feature flags, bitácora de auditoría y exportación consolidada en paquetes `.zip` con archivos CSV compatibles con Excel.

4. **Microservicios de Negocio Autónomos (`services/ms-*/`, puertos `4101..4115`):**
   - Cada microservicio es completamente independiente: posee su propio módulo Go (`backend/go.mod` sin directivas `replace` ni referencias a carpetas externas), su esquema SQL incremental, su microfrontend React/TypeScript (`frontend/`) y sus artefactos compilados en `public/ui.js`.
   - El navegador de cada microfrontend consume exclusivamente su propio prefijo (`/api/v1/<servicio>/*`). Toda integración de datos entre dominios se ejecuta en el servidor mediante el bus S2S del Gateway (`/api/v1/s2s/<destino>/*`), y las integraciones visuales entre módulos (como el visor de documentos Carta, Media Carta y Tirilla 80mm provisto por `ms-impresiones`) se resuelven dinámicamente mediante el contrato de `capabilities` federadas del SDK.

---

## 2. Anatomía Estándar de un Microservicio

Todos los microservicios de negocio comparten exactamente la misma estructura física para facilitar lectura, mantenimiento y despliegue independiente:

```text
services/ms-<slug>/
├── manifest.json                         # Metadatos del servicio, módulos, capacidades y bundleHash SHA-256
├── Dockerfile                            # Build multi-etapa autónomo (Node UI + Go API + runtime Alpine)
├── .env.example                          # Configuración mínima (PORT, GATEWAY_URL, S2S_SHARED_KEY, DB_*)
├── public/
│   └── ui.js                             # Bundle ESM del microfrontend servido desde disco en tiempo de ejecución
├── backend/
│   ├── go.mod / go.sum                   # Módulo Go aislado (module ms-<slug>)
│   ├── cmd/main.go                       # Punto de entrada HTTP y registro ante el Gateway
│   ├── migrations/                       # Migraciones SQL numeradas e idempotentes (001_*.sql, 002_*.sql...)
│   └── internal/
│       ├── domain/                       # Entidades, reglas puras, TenantScope y puertos (sin HTTP ni SQL)
│       ├── application/                  # Casos de uso y orquestación de negocio
│       ├── bootstrap/                    # Inyección de dependencias y ciclo de vida del servicio
│       ├── infrastructure/
│       │   ├── http/                     # Handlers chi y mapeo DTO
│       │   ├── persistence/
│       │   │   ├── postgres/             # Adaptador PostgreSQL (pgx) por tenant
│       │   │   └── memory/               # Adaptador en memoria para pruebas unitarias y E2E
│       │   └── s2s/                      # Adaptadores de integración S2S vía Gateway
│       └── platform/                     # Paquetes técnicos autónomos (dbpool, authguard, licensegate, gateway, runtimeassets)
└── frontend/
    ├── package.json / tsconfig.json / sdk.d.ts
    ├── index.tsx                         # Punto de entrada ESM (export default + capabilities opcionales)
    ├── domain/                           # Modelos inmutables (models.ts), reglas puras (rules.ts) y puertos (ports.ts)
    ├── application/                      # Casos de uso del cliente (actions.ts)
    ├── infrastructure/                   # Mappers JSON (mappers.ts) y cliente HTTP acotado (httpRepository.ts)
    └── presentation/                     # Hooks, componentes modales/tablas y páginas por módulo licenciado
```

### Contratos de Integración y Límites Arquitectónicos

- **Backend Go:** ningún archivo productivo excede `450` líneas; las capas `domain` y `application` no importan `net/http`, `pgx`, `chi` ni plantillas HTML; el servidor expone datos JSON puros y sirve `public/ui.js` desde disco.
- **Frontend React/TypeScript:** ningún archivo `.ts`/`.tsx` productivo excede `300` líneas (`250` líneas en `@platform/ui-sdk`); `domain` es libre de React y de HTTP; `presentation` no realiza llamadas `fetch` directas ni referencia rutas `/api/v1/`; `infrastructure` únicamente llama rutas bajo `/api/v1/<servicio>`.
- **Migraciones Incrementales:** cada servicio registra sus versiones aplicadas con checksum SHA-256 en `<esquema>.schema_migrations` bajo bloqueo transaccional `pg_advisory_xact_lock`, evitando re-ejecuciones o colisiones en arranque concurrente.

---

## 3. Catálogo de Servicios

| Servicio | Módulo Go | Esquema SQL | Puerto | Responsabilidad Principal |
| :--- | :--- | :--- | :---: | :--- |
| `core` | `ms-core` | `core_control` | `4000` | Gateway Norte-Sur/S2S, identidad `Argon2id`, aprovisionamiento multi-DB y shell web anfitrión. |
| `ms-platform` | `ms-platform` | — | `4100` | Distribución ESM de `@platform/ui-sdk`, shims React, hoja de estilos responsiva y contratos S2S. |
| `ms-facturacion` | `ms-facturacion` | `invoicing` | `4101` | Facturación POS/estándar, cotizaciones, notas crédito/débito, transmisión electrónica DIAN y orquestación S2S. |
| `ms-clientes` | `ms-clientes` | `customers` | `4102` | Directorio CRM de terceros, convenios corporativos, tarifas especiales, cupos y cartera CxC con abonos. |
| `ms-inventario` | `ms-inventario` | `inventory` | `4103` | Catálogo de productos, multi-bodega, existencias, costo promedio ponderado, traslados, Kardex y solicitudes. |
| `ms-caja` | `ms-caja` | `treasury` | `4104` | Turnos y arqueo diario de efectivo, ingresos sincronizados con POS, egresos, libro de caja y tesorería bancaria. |
| `ms-comandas` | `ms-comandas` | `gastro` | `4105` | Mapa de mesas, gestión de meseros/menú, monitor KDS de cocina/barra, trazabilidad de comandas y paso a caja. |
| `ms-hoteleria` | `ms-hoteleria` | `hospitality` | `4106` | Rack de habitaciones, reservas, Check-In/Check-Out, cargos a habitación e historial de estadías. |
| `ms-taller` | `ms-taller` | `workshop` | `4107` | Recepción de vehículos por placa, órdenes de trabajo por etapas y liquidación de comisiones técnicas. |
| `ms-bascula` | `ms-bascula` | `scale` | `4108` | Pesaje camionero (Bruto/Tara/Neto), vehículos de carga, conductores, transportadoras y rutas logísticas. |
| `ms-compras` | `ms-compras` | `procurement` | `4109` | Proveedores, órdenes de compra multi-línea, cuentas por pagar e ingreso automático a inventario vía S2S. |
| `ms-agenda` | `ms-agenda` | `scheduling` | `4110` | Recursos profesionales, programación de citas con control de solapamiento e historial operativo. |
| `ms-taquilla` | `ms-taquilla` | `ticketing` | `4111` | Eventos, control de aforos y emisión de boletería con pases de acceso QR. |
| `ms-nomina` | `ms-nomina` | `payroll` | `4112` | Directorio de colaboradores, contratos, liquidación salarial por período y desprendibles de pago. |
| `ms-contabilidad` | `ms-contabilidad` | `accounting` | `4113` | Plan Único de Cuentas (PUC), comprobantes de partida doble, estados financieros, retenciones, exógena, UGPP, RST y sanciones. |
| `ms-reportes` | `ms-reportes` | `reporting` | `4114` | Hub modular de reportes por servicio licenciado, consolidación concurrente S2S (`/consolidated`), cortes ejecutivos y CSV. |
| `ms-impresiones` | `ms-impresiones` | `printing` | `4115` | Configuración de membrete corporativo, API JSON de renderizado y capacidad UI federada `document_print` (Carta, Media Carta, 80mm, Taller). |
| `ms-admin` | `ms-admin` | `core_control` | `4116` | Administración global multi-empresa, RBAC interno con 2FA, catálogo comercial, feature flags, auditoría y exportaciones ZIP/CSV. |

---

## 4. Herramienta CLI `proveko`

El repositorio incluye una herramienta CLI en Go (`tools/proveko-cli`) para estandarizar la creación y mantenimiento de servicios, módulos, campos y migraciones.

Compilar la CLI:

```bash
make cli
```

### Generación de componentes

```bash
# Crear un nuevo microservicio autónomo completo (backend Go + frontend React + Dockerfile + manifest.json)
./proveko create --microservice new "api-publica" --title "API Pública y Webhooks" --category "Integraciones"

# Agregar un nuevo módulo funcional a un microservicio existente
./proveko create --module "conciliacion_bancaria" --service "ms-contabilidad" --title "Conciliación Bancaria"

# Crear una nueva migración SQL numerada secuencialmente
./proveko create --migration "add_tax_regime" --service "ms-clientes"
```

### Mapeo e inspección de campos entre capas

```bash
# Inspeccionar los 5 puntos de mapeo de una entidad (domain Go, postgres, memory, domain TS, mappers TS)
./proveko field --inspect --service "ms-clientes" --entity "Customer"

# Generar la migración SQL incremental y ubicar/aplicar el campo en las capas del servicio
./proveko field --add \
  --service "ms-clientes" \
  --entity "Customer" \
  --table "customers" \
  --column "tax_regime" \
  --sql "VARCHAR(40) NOT NULL DEFAULT 'ORDINARIO'" \
  --go "TaxRegime:string" \
  --ts "taxRegime:string"
```

### Ejecución de migraciones (generales o específicas)

```bash
# Consultar migraciones aplicadas y pendientes
./proveko migrate status [--service ms-contabilidad] [--tenant <tenant-id>]

# Aplicar migraciones pendientes en todo el clúster (core y todos los microservicios sobre todas las BDs)
./proveko migrate up

# Aplicar únicamente las migraciones de un microservicio específico o una empresa/versión puntual
./proveko migrate up --service ms-contabilidad [--tenant <tenant-id>] [--target 002_add_retention_regime]
```

### Sincronización y auditoría arquitectónica

```bash
# Sincronizar @platform/ui-sdk, compilar bundles MFE, actualizar hashes SHA-256 y compilar core/frontend-shell
./proveko sync [--service ms-contabilidad]

# Auditar cumplimiento de límites de líneas, separación hexagonal, pureza de capas y frontera de APIs
./proveko audit [--service ms-contabilidad]
```

---

## 5. Puesta en Marcha, Pruebas y Despliegue

### Variables de entorno y arranque local con Docker Compose

```bash
cp .env.example .env
make cli
./proveko sync
docker compose up -d --build
```

El Gateway y la interfaz web principal quedan disponibles en `http://localhost:4000` (la consola administrativa corporativa opera en `/consola-admin`).

### Pruebas unitarias, de arquitectura y extremo a extremo

```bash
# Auditoría estática completa de arquitectura Go y frontend
./proveko audit

# Pruebas con detector de condiciones de carrera (-race) en los 18 backends, CLI y suite E2E/Fitness
make test
```

### Despliegue autónomo de un microservicio en un servidor independiente

Cada carpeta `services/ms-<slug>/` es autosuficiente y puede construirse y ejecutarse fuera del monorepo sin dependencias locales compartidas:

```bash
scp -r services/ms-facturacion usuario@servidor-destino:/opt/ms-facturacion
ssh usuario@servidor-destino "cd /opt/ms-facturacion && docker build -t ms-facturacion . && docker run -d --env-file .env -p 4101:4101 ms-facturacion"
```
