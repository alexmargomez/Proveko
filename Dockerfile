FROM node:20-alpine AS ui-builder
WORKDIR /src/frontend-shell
COPY core/frontend-shell/package.json core/frontend-shell/package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY core/frontend-shell/ ./
RUN npm run build

FROM golang:1.22-alpine AS go-builder
ENV CGO_ENABLED=0 GOOS=linux GOMAXPROCS=2 GOGC=75
WORKDIR /src/backend
COPY core/backend/go.mod core/backend/go.sum ./
RUN go mod download
COPY core/backend/ ./
RUN go build -p 2 -trimpath -ldflags="-s -w" -o /out/api ./cmd/main.go

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata && adduser -D -u 10001 appuser
WORKDIR /app
COPY --from=go-builder /out/api /app/api
COPY --from=ui-builder /src/public /app/public
COPY core/backend/internal/infrastructure/catalog /app/catalog
USER appuser
EXPOSE 4000
ENTRYPOINT ["/app/api"]
