FROM golang:1.21-alpine AS builder

WORKDIR /app

# Copy go mod files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build
RUN CGO_ENABLED=0 GOOS=linux go build -o main .

FROM alpine:latest

# Install PostgreSQL client tools (pg_dump, pg_restore)
RUN apk --no-cache add ca-certificates postgresql-client

WORKDIR /root/

COPY --from=builder /app/main .

# Create backup directory
RUN mkdir -p /backups

EXPOSE 8080

CMD ["./main"]

