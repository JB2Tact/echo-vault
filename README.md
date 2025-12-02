# 🎙️ EchoVault

**Privacy-first voice notes with AI transcription and smart summaries**

[![Live Demo](https://img.shields.io/badge/🚀-Live%20Demo-blue)](https://echovault.vercel.app)
[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-❤️-red)](https://github.com/yourusername/echovault)

> **🔒 Your data never leaves your browser.** EchoVault is 100% local-first with optional AI features using your own API keys.

## ✨ Features

- 🎙️ **High-quality audio recording** with real-time waveform
- 📝 **Instant transcription** (Web Speech API + AssemblyAI)
- 🤖 **AI-powered summaries** (Google Gemini)
- 🏷️ **Smart categorization** with spaced repetition learning
- 📊 **Study sessions** with progress tracking
- 🔍 **Full-text search** across all notes
- 📱 **Responsive design** - works on desktop and mobile
- 🌙 **Dark theme** with beautiful gradients
- 💾 **Local storage** - no accounts required
- 🔒 **Privacy-first** - your notes stay on your device

## 🚀 Quick Start

### Option 1: Use the Hosted Version
Visit **[echovault.vercel.app](https://echovault.vercel.app)** and start recording immediately!

### Option 2: Self-Host
```bash
git clone https://github.com/yourusername/echovault.git
cd echovault/web
npm install
npm run dev
```

## 🔧 Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: TailwindCSS
- **Storage**: IndexedDB (via localforage)
- **Audio**: Web Audio API + MediaRecorder
- **Transcription**: Web Speech API + AssemblyAI (optional)
- **AI**: Google Gemini (optional)
- **Deployment**: Vercel

## 🔑 API Keys (Optional)

EchoVault works great without any API keys using browser-native features. For enhanced functionality:

### AssemblyAI (Better Transcription)
1. Get a free API key at [assemblyai.com](https://assemblyai.com)
2. Go to Settings in EchoVault
3. Paste your key in the AssemblyAI field

### Google Gemini (AI Summaries)
1. Get a free API key at [ai.google.dev](https://ai.google.dev)
2. Go to Settings in EchoVault  
3. Paste your key in the Gemini field

> **🔒 Privacy Note**: API keys are stored locally in your browser and never sent to our servers.

## 📱 Screenshots

| Recording | Notes View | AI Summary |
|-----------|------------|------------|
| ![Recording](docs/recording.png) | ![Notes](docs/notes.png) | ![Summary](docs/summary.png) |

## 🤝 Contributing

We love contributions! Here's how to get started:

1. **Fork the repo**
2. **Create a branch**: `git checkout -b feature/amazing-feature`
3. **Make changes** and test locally
4. **Commit**: `git commit -m 'Add amazing feature'`
5. **Push**: `git push origin feature/amazing-feature`
6. **Open a Pull Request**

### Development Setup
```bash
git clone https://github.com/yourusername/echovault.git
cd echovault/web
npm install
npm run dev
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [AssemblyAI](https://assemblyai.com) for excellent speech-to-text API
- [Google Gemini](https://ai.google.dev) for powerful AI summarization
- [Lucide](https://lucide.dev) for beautiful icons
- [TailwindCSS](https://tailwindcss.com) for styling

## 🐛 Issues & Support

- **Bug reports**: [Open an issue](https://github.com/yourusername/echovault/issues)
- **Feature requests**: [Start a discussion](https://github.com/yourusername/echovault/discussions)
- **Questions**: Check our [FAQ](docs/FAQ.md) or open a discussion

---

**Made with ❤️ for privacy-conscious note-takers**
