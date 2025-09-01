# Kanata Tray - Makefile
.PHONY: help install dev build clean test format lint tauri-dev tauri-build setup

# Default target
help:
	@echo "Available commands:"
	@echo "  install     - Install dependencies with Bun"
	@echo "  dev         - Start development server"
	@echo "  tauri-dev   - Start Tauri development"
	@echo "  build       - Build the project"
	@echo "  tauri-build - Build Tauri app for production"
	@echo "  clean       - Clean build artifacts"
	@echo "  format      - Format code"
	@echo "  lint        - Lint code"
	@echo "  test        - Run tests"
	@echo "  git-init    - Initialize git repository"
	@echo "  git-push    - Push to GitHub (jellydn)"


# Install dependencies
install:
	@echo "📦 Installing dependencies with Bun..."
	bun install

# Development
dev:
	@echo "🚀 Starting development server..."
	bun run dev

tauri-dev:
	@echo "🚀 Starting Tauri development..."
	bun run tauri:dev

# Building
build:
	@echo "🏗️  Building project..."
	bun run build

tauri-build:
	@echo "🏗️  Building Tauri app..."
	bun run tauri:build

# Maintenance
clean:
	@echo "🧹 Cleaning build artifacts..."
	rm -rf dist/
	rm -rf src-tauri/target/
	rm -rf node_modules/

format:
	@echo "✨ Formatting code..."
	bunx prettier --write src/
	cargo fmt --manifest-path=src-tauri/Cargo.toml

lint:
	@echo "🔍 Linting code..."
	bunx eslint src/ --ext .ts,.tsx
	cargo clippy --manifest-path=src-tauri/Cargo.toml

test:
	@echo "🧪 Running tests..."
	bun test
	cargo test --manifest-path=src-tauri/Cargo.toml

# Prerequisites check
check-bun:
	@which bun > /dev/null || (echo "❌ Bun is not installed. Install from https://bun.sh" && exit 1)

check-rust:
	@which cargo > /dev/null || (echo "❌ Rust is not installed. Install from https://rustup.rs" && exit 1)

check-tauri:
	@which tauri > /dev/null || (echo "📦 Installing Tauri CLI..." && cargo install tauri-cli@^1.0 --locked)


# Ensure prerequisites before running targets
install: check-bun
tauri-dev: check-rust check-tauri
tauri-build: check-rust check-tauri
