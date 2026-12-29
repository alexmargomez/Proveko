FROM node:20-alpine AS ui-builder
WORKDIR /src/frontend-shell
COPY frontend-shell/package.json frontend-shell/package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY frontend-shell/ ./
RUN npm run build

FROM golang:1.22-alpine AS api-builder
ENV CGO_ENABLED=0 GOOS=linux GOMAXPROCS=2 GOGC=75
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN go build -p 2 -trimpath -ldflags="-s -w" -o /out/api ./cmd/main.go

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata && adduser -D -u 10001 appuser
WORKDIR /app
COPY --from=api-builder /out/api /app/api
COPY --from=ui-builder /src/public /app/public
COPY backend/internal/infrastructure/catalog /app/catalog
USER appuser
EXPOSE 4000
ENTRYPOINT ["/app/api"]
