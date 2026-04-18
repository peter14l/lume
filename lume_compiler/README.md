# Lume Compiler (lumec)

A TypeScript-based compiler that transforms **LumeDown** (`.lmd`) files into immersive **.lume** book bundles.

## Overview

Lume is a next-generation immersive reading format. Every chapter defines a "Scene" (background, particles, audio) to create an atmospheric reading experience. The compiler handles:

- **Front matter parsing** (YAML metadata and custom scenes)
- **Tokenization** (LumeDown directives and inline styles)
- **AST generation** (hierarchical tree structure)
- **Validation** (strict checks for scenes, assets, audio limits)
- **Bundling** (ZIP archive with DEFLATE compression)

## Installation

```bash
npm install
npm run build
```

## CLI Usage

### Compile a LumeDown file

```bash
lumec compile book.lmd -o output.lume
```

Options:
- `-o, --output <path>` - Output file path (default: book.lume)
- `-a, --assets <path>` - Path to assets folder
- `-v, --verbose` - Show detailed output
- `--no-validate` - Skip validation step

### Validate without compiling

```bash
lumec validate book.lmd
lumec validate output.lume
```

### Inspect a .lume bundle

```bash
lumec inspect output.lume
```

## Programmatic API

```typescript
import { compile } from 'lumec';

const result = await compile(lumeDownContent, {
  sourcePath: './src',
  outputPath: './book.lume',
  validate: true,
});

if (result.success) {
  console.log('Compiled successfully!');
  console.log(`Chapters: ${result.chapters?.length}`);
}
```

## LumeDown Syntax

### Front Matter

```yaml
---
title: "The Quiet Geography"
author: "Elara Voss"
language: en
cover: ./assets/cover.webp
font_body: Lora
font_heading: Playfair Display
custom_scenes:
  - id: cathedral
    label: "Cathedral"
    bg_gradient:
      type: radial
      origin: ["50%", "80%"]
      stops:
        - color: "#0a0810"
          position: "0%"
    particle:
      type: dust
      color: "#c8b8ff"
    ...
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
# Heading 1
## Heading 2

Regular paragraph with [styled text]{.glow} and *emphasis* and **strong**.

@beat pause 800ms
@beat breathe
@beat heartbeat

@fx rumble intensity:light duration:2s
@fx flash color:#ff0000 duration:500ms
@fx wind direction:left intensity:0.3
@fx rain intensity:medium

@divider ripple
@divider spark
@divider ember
```

### Inline Styles

| Syntax | Effect |
|--------|--------|
| `[text]{.glow}` | Glowing text in scene accent color |
| `[text]{.whisper}` | Smaller, more transparent text |
| `[text]{.emphasis}` | Italic with slight letter-spacing |
| `[text]{.heavy}` | Heavier weight, slight size increase |
| `[text]{.redacted}` | Struck through / blacked out |
| `[text]{.echo}` | Text followed by ripple echo |
| `*emphasis*` | Italic |
| `**strong**` | Bold |

## Project Structure

```
lume_compiler/
├── src/
│   ├── schema/
│   │   ├── manifest.ts      # Manifest JSON schema
│   │   ├── chapter.ts       # Chapter JSON schema
│   │   └── index.ts         # Schema exports
│   ├── compiler/
│   │   ├── frontmatter.ts   # YAML front matter parser
│   │   ├── tokenizer.ts     # LumeDown tokenizer
│   │   ├── parser.ts        # AST parser
│   │   ├── validator.ts     # Validation logic
│   │   ├── bundler.ts       # ZIP bundler
│   │   └── index.ts         # Compiler exports
│   ├── cli.ts               # Command-line interface
│   └── index.ts             # Main API exports
├── test/
│   ├── fixtures/
│   │   └── sample_book.lmd  # Example LumeDown file
│   └── compiler.test.ts     # Test suite
├── package.json
├── tsconfig.json
└── README.md
```

## Built-in Scenes

- `forest` - Ancient woodland with fireflies
- `ocean` - Vast water with bioluminescent drift
- `fire` - Ember and ash atmosphere
- `snow` - Winter silence with falling flakes
- `void` - Psychological space with star dust
- `desert` - Ancient stillness with sand particles
- `city` - Urban night with neon and rain
- `dawn` - First light with golden motes

## Validation Rules

The validator enforces:

- **Scene references** must be valid (built-in or custom)
- **Mood references** are checked against scene definitions
- **Assets** must exist in expected locations:
  - Images: `./assets/images/`
  - Audio: `./assets/audio/`
  - Fonts: `./assets/fonts/`
- **Audio file size** max 2MB per OGG file
- **FX effects** must be from valid set
- **Divider styles** must be valid
- **Inline classes** must be valid

## Output Bundle Structure

```
book.lume (ZIP)
├── manifest.json          # Book metadata + chapter index
├── cover.webp             # Cover image
├── content/
│   ├── chapter_01.json    # Compiled chapter data
│   ├── chapter_02.json
│   └── ...
└── assets/
    ├── fonts/             # Embedded WOFF2 fonts
    ├── images/            # Inline images
    └── audio/             # Ambient audio tracks (.ogg, max 2MB)
```

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run tests
npm test

# Watch mode
npm run dev
```

## License

MIT
