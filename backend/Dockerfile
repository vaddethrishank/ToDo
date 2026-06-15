# --- Phase 1: Build the App ---
FROM golang:1.26-alpine AS builder

WORKDIR /app

# Download dependencies first (this caches them to make future builds faster)
COPY go.mod go.sum ./
RUN go mod download

# Copy your actual code
COPY . .

# Compile the app
RUN go build -o main .

# --- Phase 2: Run the App ---
FROM alpine:latest

WORKDIR /root/

# Bring over the compiled app from Phase 1
COPY --from=builder /app/main .

EXPOSE 8080

CMD ["./main"]