# Lume — The Immersive Reading Format

> **PDFs are static. EPUBs are functional but ugly. Neither was built for the experience of reading.**

Lume is a next-generation immersive book format where every chapter breathes — with atmospheric backgrounds, ambient particle systems, cinematic color transitions, and typographic animations that respond to the emotional tone of the prose.

This repository contains the complete Lume ecosystem: the **Lume Compiler** (`lumec`) for authoring `.lume` books, and the **Lume Reader** Flutter app for experiencing them.

---

## 📁 Repository Structure

```
├── lume_compiler/     # TypeScript compiler (Node.js)
│   ├── src/           # Compiler source code
│   ├── dist/          # Compiled JavaScript output
│   └── package.json   # npm configuration
├── lume_reader/       # Flutter reader application
│   ├── lib/           # Dart source code
│   └── pubspec.yaml   # Flutter dependencies
└── lume_prd.md        # Full Product Requirements Document
```

---

## ✨ What is Lume?

A `.lume` file is a ZIP archive containing:
- **manifest.json** — Book metadata and chapter index
- **content/** — Compiled chapter JSON files
- **assets/** — Fonts, images, and ambient audio
- **cover.webp** — Cover image

Books are written in **LumeDown** — a superset of Markdown with scene directives — then compiled into `.lume` bundles.

### Built-in Scenes
- `forest` — Ancient woodland with fireflies/spores
- `ocean` — Vast water with bioluminescent drift
- `fire` — Ember and ash atmosphere
- `snow` — Winter silence with falling flakes
- `void` — Psychological space with star dust
- `desert` — Ancient stillness with sand particles
- `city` — Urban night with neon and rain
- `dawn` — First light with golden motes

---

## 📝 LumeDown Syntax

### Front Matter (YAML)
```yaml
---
title: "The Quiet Geography"
author: "Elara Voss"
language: en
cover: ./assets/cover.webp
font_body: Lora
font_heading: Playfair Display
---chapter---
```

### Chapter Directives
```markdown
@chapter
id: ch_01
title: "The Forest Remembers"
scene: forest
mood: contemplative
transition_in: fade
transition_out: dissolve
ambient_audio: forest.ogg
ambient_volume: 0.3
```

### Content Elements
```markdown
# Chapter Title

She had not spoken in [three years]{.glow}.

@beat pause 800ms

The ground shifted. Not an earthquake. Something older.

@fx rumble intensity:light duration:2s

@divider ripple
```

### Inline Styles
| Syntax | Effect |
|--------|--------|
| `[text]{.glow}` | Glowing text in scene accent color |
| `[text]{.whisper}` | Smaller, more transparent text |
| `[text]{.emphasis}` | Italic with letter-spacing |
| `[text]{.heavy}` | Heavier weight, size increase |
| `[text]{.redacted}` | Struck through / blacked out |
| `[text]{.echo}` | Text with ripple echo effect |
| `*emphasis*` | Italic |
| `**strong**` | Bold |

### FX Directives
```markdown
@fx rumble intensity:light|medium|heavy duration:<time>
@fx flash color:<hex> duration:<time>
@fx wind direction:left|right intensity:<0.0-1.0>
@fx rain intensity:light|medium|heavy
@fx fog density:<0.0-1.0> color:<hex>
@fx vignette intensity:<0.0-1.0> color:<hex>
@fx pulse color:<hex> scale:<1.0-1.5> duration:<time>
@fx ripple origin:top|center|bottom color:<hex>
```

### Beat Directives (Pacing)
```markdown
@beat pause <duration>     # Reading pause with pulse
@beat breathe              # Slow ambient pulse (~3s)
@beat heartbeat            # Fast pulse for tension
```

---

## 🔧 Compiling Methods

### Prerequisites
- **Node.js 18+** (for the compiler)
- **Flutter 3.0+** (for the reader app)

### 1. Install & Build the Compiler

```bash
cd lume_compiler
npm install
npm run build
```

### 2. Compile a LumeDown File

**CLI Usage:**
```bash
# Global install
npm link

# Compile a book
lumec compile book.lmd -o output.lume

# With options
lumec compile book.lmd -o book.lume -a ./assets --verbose
```

**Available Commands:**
- `lumec compile <input>` — Compile `.lmd` to `.lume`
- `lumec validate <file>` — Validate `.lmd` or `.lume` file
- `lumec inspect <file>` — Inspect `.lume` bundle contents

**CLI Options:**
- `-o, --output <path>` — Output file path (default: `book.lume`)
- `-a, --assets <path>` — Path to assets folder
- `-v, --verbose` — Show detailed output
- `--no-validate` — Skip validation step

### 3. Programmatic API

```typescript
import { compile } from './lume_compiler/dist/index.js';

const result = await compile(lumeDownContent, {
  sourcePath: './src',
  outputPath: './book.lume',
  validate: true,
});

if (result.success) {
  console.log(`Compiled ${result.chapters?.length} chapters`);
}
```

### 4. Build the Flutter Reader

```bash
cd lume_reader

# Get dependencies
flutter pub get

# Build for Android
flutter build apk

# Build for iOS
flutter build ios

# Run in debug mode
flutter run
```

---

## 🏗️ Architecture

### Compiler Pipeline (`lume_compiler`)
```
.lmd file → Tokenizer → AST Parser → Validator → Bundler → .lume ZIP
```

| Component | Purpose |
|-----------|---------|
| `tokenizer.ts` | Lexical analysis of LumeDown directives |
| `parser.ts` | AST generation from tokens |
| `validator.ts` | Scene, asset, and audio validation |
| `bundler.ts` | ZIP archive creation with DEFLATE |
| `cli.ts` | Command-line interface |

### Reader App (`lume_reader`)
- **Flutter** + **Riverpod** for state management
- Custom rendering engine for particle systems
- Scene-based atmospheric backgrounds
- Animation system for text reveals and transitions

---

## 🚀 Quick Start

1. **Write** your book in LumeDown (`.lmd`)
2. **Compile** with `lumec compile book.lmd`
3. **Open** the resulting `.lume` file in the Lume Reader app

See `lume_prd.md` for the complete specification.

---

## 📜 License

MIT License — see [LICENSE](LICENSE) file.

---

## 🤝 Contributing

This is an open format. Anyone can build a reader. The Lume Reader app is the reference implementation.

**Core Principles:**
- Atmosphere over decoration
- Authors write words, not code
- Performance-first (60fps on mid-range devices)
- Accessibility never compromised
