# Kanata Tray - Makefile
.PHONY: help install dev build clean test format lint tauri-dev tauri-build setup

# Default target
help:
	@echo "Available commands:"
	@echo "  setup       - Initial setup (install deps, setup git)"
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

# Initial setup
setup: git-init install
	@echo "✅ Initial setup complete!"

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

# Git operations
git-init:
	@echo "📁 Initializing Git repository..."
	git init
	git add .
	git commit -m "feat: initial Kanata tray app setup with Tauri + React" \
		-m "🚀 Features:" \
		-m "- Tauri + React + TypeScript setup" \
		-m "- System tray with basic menu" \
		-m "- Project structure for Kanata integration" \
		-m "- Bun package manager" \
		-m "- Makefile for easy management" \
		-m "" \
		-m "🎯 Planned Features:" \
		-m "- Config selection with auto-start" \
		-m "- Device management" \
		-m "- Real-time log viewer" \
		-m "- Settings persistence" \
		-m "" \
		-m "🤖 Generated with Claude Code" \
		-m "" \
		-m "Co-Authored-By: Claude <noreply@anthropic.com>"

git-push:
	@echo "🚀 Pushing to GitHub..."
	@read -p "Enter repository name [kanata-tray]: " repo_name; \
	repo_name=$${repo_name:-kanata-tray}; \
	echo "Creating repository: $$repo_name"; \
	gh repo create jellydn/$$repo_name --public --source=. --remote=origin --push || \
	(git remote add origin https://github.com/jellydn/$$repo_name.git && git push -u origin main)

# Prerequisites check
check-bun:
	@which bun > /dev/null || (echo "❌ Bun is not installed. Install from https://bun.sh" && exit 1)

check-rust:
	@which cargo > /dev/null || (echo "❌ Rust is not installed. Install from https://rustup.rs" && exit 1)

check-tauri:
	@which tauri > /dev/null || (echo "📦 Installing Tauri CLI..." && cargo install tauri-cli@^1.0 --locked)

check-gh:
	@which gh > /dev/null || (echo "❌ GitHub CLI is not installed. Install from https://cli.github.com" && exit 1)

# Ensure prerequisites before running targets
install: check-bun
tauri-dev: check-rust check-tauri
tauri-build: check-rust check-tauri
git-push: check-gh