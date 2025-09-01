# Kanata Tray

A modern system tray application for managing [Kanata](https://github.com/jtroo/kanata) keyboard remapping configurations.

## ✨ Features

- 🎛️ **Config Selection**: Easily select and switch between different Kanata configurations
- ⚡ **Auto-Start**: Automatically start Kanata with your preferred config on app launch
- 🖱️ **Device Management**: Attach Kanata to specific input devices
- 📋 **Log Viewer**: Real-time log viewing with filtering capabilities
- 🎨 **Modern UI**: Built with React and Tauri for a native, performant experience

## 🚀 Quick Start

### Prerequisites

- [Bun](https://bun.sh) - Fast JavaScript runtime and package manager
- [Rust](https://rustup.rs) - Required for Tauri backend
- [Kanata](https://github.com/jtroo/kanata) - The keyboard remapper this app manages

### Installation

```bash
# Clone the repository
git clone https://github.com/jellydn/kanata-tray.git
cd kanata-tray

# Install dependencies
make install

# Start development
make tauri-dev
```

### Available Commands

```bash
make help           # Show all available commands
make install        # Install dependencies with Bun
make dev           # Start development server
make tauri-dev     # Start Tauri development
make build         # Build the project
make tauri-build   # Build Tauri app for production
make clean         # Clean build artifacts
make format        # Format code
make lint          # Lint code
make test          # Run tests
```

## 🏗️ Architecture

### Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Rust + Tauri
- **Package Manager**: Bun
- **Build System**: Makefile

### Project Structure

```
kanata-tray/
├── src/                    # React frontend
│   ├── components/         # UI components
│   ├── hooks/             # Custom React hooks
│   └── styles/            # CSS styles
├── src-tauri/             # Rust backend
│   ├── src/
│   │   ├── main.rs        # Entry point
│   │   ├── kanata_manager.rs  # Kanata process management
│   │   ├── settings.rs    # App settings
│   │   └── ...
│   └── Cargo.toml
├── Makefile               # Build automation
└── README.md
```

## 🎯 Roadmap

- [x] Basic Tauri + React setup
- [x] System tray integration
- [ ] Kanata process management
- [ ] Config selection UI
- [ ] Auto-start functionality
- [ ] Device management
- [ ] Real-time log viewer
- [ ] Settings persistence
- [ ] Cross-platform builds

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Kanata](https://github.com/jtroo/kanata) - The amazing keyboard remapper
- [Tauri](https://tauri.app) - For the excellent framework
- [React](https://react.dev) - For the UI library