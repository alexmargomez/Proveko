FROM node:20-alpine AS ui-builder
WORKDIR /src/frontend
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN mkdir -p /src/public && npm run build && cp styles/theme.css /src/public/theme.css && cp ui-sdk.d.ts /src/public/ui-sdk.d.ts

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
COPY public /app/public
COPY --from=ui-builder /src/public/ui-sdk.js /app/public/ui-sdk.js
COPY manifest.json /app/manifest.json
USER appuser
EXPOSE 4100
ENTRYPOINT ["/app/api"]
