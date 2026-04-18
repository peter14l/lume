# Lume — Product Requirements Document
### The Immersive Reading Format for the Modern Age
**Version 1.0 · Master PRD**

---

> **How to use this document:** This PRD is structured in two parts. **Part I** covers the `.lume` file format specification — the authoring syntax, compiler pipeline, file schema, and visual grammar. **Part II** covers the Lume Reader App — the Flutter application that opens, renders, and distributes `.lume` files. Supply both parts to your AI coding tools together. They are deeply interdependent.

---

## Table of Contents

1. [Vision & Philosophy](#1-vision--philosophy)
2. [Part I — The .lume Format](#part-i--the-lume-format)
   - 2.1 [Format Overview](#21-format-overview)
   - 2.2 [Authoring Syntax (.lumedown)](#22-authoring-syntax-lumedown)
   - 2.3 [Scene System & Visual Grammar](#23-scene-system--visual-grammar)
   - 2.4 [Color Gradient Palette](#24-color-gradient-palette)
   - 2.5 [Particle System Spec](#25-particle-system-spec)
   - 2.6 [Animation System](#26-animation-system)
   - 2.7 [Typography System](#27-typography-system)
   - 2.8 [.lume Bundle Schema (JSON)](#28-lume-bundle-schema-json)
   - 2.9 [Compiler Pipeline](#29-compiler-pipeline)
3. [Part II — The Lume Reader App](#part-ii--the-lume-reader-app)
   - 3.1 [App Overview & Platforms](#31-app-overview--platforms)
   - 3.2 [Tech Stack](#32-tech-stack)
   - 3.3 [Architecture](#33-architecture)
   - 3.4 [Screen Inventory](#34-screen-inventory)
   - 3.5 [Rendering Engine](#35-rendering-engine)
   - 3.6 [Animation Implementation](#36-animation-implementation)
   - 3.7 [File Handling & Deep Links](#37-file-handling--deep-links)
   - 3.8 [Reader UX Interactions](#38-reader-ux-interactions)
   - 3.9 [Design System](#39-design-system)
   - 3.10 [Data Layer & State](#310-data-layer--state)
   - 3.11 [Performance Targets](#311-performance-targets)
   - 3.12 [Build & Distribution](#312-build--distribution)

---

## 1. Vision & Philosophy

**PDFs are static. EPUBs are functional but ugly. Neither was built for the experience of reading.**

`.lume` is a next-generation immersive book format. Every chapter breathes — with atmospheric backgrounds, ambient particle systems, cinematic color transitions, and typographic animations that respond to the emotional tone of the prose. A chapter set in a midnight forest *feels* like a midnight forest. An ocean crossing *moves* like the sea.

### Core Principles

- **Atmosphere over decoration.** Every visual effect must serve the emotional tone of the text. Nothing is decorative without purpose.
- **Authors write words, not code.** The authoring syntax (`.lumedown`) is as simple as Markdown, with a handful of extra directives for scene, mood, and effects.
- **Open format.** The `.lume` bundle schema is publicly documented. Anyone can build a reader. The Lume Reader app is the reference implementation.
- **Performance-first.** All effects must run at 60fps on mid-range Android hardware (2022 devices, 4GB RAM). No effect is worth a dropped frame.
- **Accessibility never compromised.** Every animation can be disabled via a system-level reduced-motion setting. High-contrast mode is fully supported.

---

# Part I — The .lume Format

## 2.1 Format Overview

A `.lume` file is a **ZIP archive** with the `.lume` extension containing:

```
book.lume (ZIP archive)
├── manifest.json          # Book metadata + chapter index
├── content/
│   ├── chapter_01.json    # Compiled chapter data
│   ├── chapter_02.json
│   └── ...
├── assets/
│   ├── fonts/             # Embedded WOFF2 font files (optional)
│   ├── images/            # Inline images referenced in text
│   └── audio/             # Optional ambient audio tracks (.ogg, max 2MB each)
└── cover.webp             # Cover image (800×1200px WebP)
```

The **manifest.json** is the entry point. Readers parse it first to understand the book's structure, then load chapter JSON files on demand (lazy loading).

### Why ZIP?

- Universal support across all platforms
- Built-in compression (prose compresses extremely well, typically 80–90% reduction)
- Asset bundling without a custom binary format
- Inspectable with standard tools

---

## 2.2 Authoring Syntax (.lumedown)

Authors write books in **LumeDown** — a superset of Markdown with scene directives. Files use the `.lmd` extension. The Lume compiler converts `.lmd` files into the `.lume` bundle.

### Basic Structure

A LumeDown file begins with a YAML front matter block, followed by chapters separated by `---chapter---` dividers.

```markdown
---
title: "The Quiet Geography"
author: "Elara Voss"
language: en
version: 1.0
cover: ./assets/cover.webp
font_body: Lora
font_heading: Playfair Display
---chapter---

@chapter
id: ch_01
title: "The Forest Remembers"
scene: forest
mood: contemplative
transition_in: fade
transition_out: dissolve

# The Forest Remembers

She had not spoken in [three years]{.glow}.

@beat pause 800ms

Every tree held a version of silence she had not yet learned to read. The canopy above was a cathedral ceiling — not built but *grown*, and therefore more honest.

@fx rumble intensity:light duration:2s

The ground shifted. Not an earthquake. Something older.

@divider ripple

---chapter---

@chapter
id: ch_02
title: "The Tide"
scene: ocean
mood: vast
transition_in: wave_wash
transition_out: fade

...
```

### Directive Reference

All directives begin with `@` and are block-level (their own line). Inline effects use `{.class}` syntax.

#### Chapter Directive

```
@chapter
id: <string>                  # Unique identifier, kebab-case
title: <string>               # Display title
scene: <scene_name>           # See Scene System (2.3)
mood: <mood_name>             # See Mood System (2.3)
transition_in: <transition>   # How this chapter appears
transition_out: <transition>  # How this chapter exits
ambient_audio: <filename>     # Optional audio file from assets/audio/
ambient_volume: 0.0–1.0       # Default 0.3
```

#### Beat Directive — Pacing Control

```
@beat pause <duration>        # Insert reading pause (subtle pulse animation)
@beat breathe                 # Slow ambient pulse, ~3s cycle
@beat heartbeat               # Fast pulse, used for tension
```

#### FX Directive — Environmental Effects

```
@fx <effect> [params]

Available effects:
  rumble    intensity:<light|medium|heavy>  duration:<time>
  flash     color:<hex>  duration:<time>
  wind      direction:<left|right>  intensity:<0.0-1.0>
  rain      intensity:<light|medium|heavy>
  fog       density:<0.0-1.0>  color:<hex>
  vignette  intensity:<0.0-1.0>  color:<hex>
  pulse     color:<hex>  scale:<1.0-1.5>  duration:<time>
  ripple    origin:<top|center|bottom>  color:<hex>
  shockwave origin:<x%,y%>  radius:<px>
  dim       opacity:<0.0-1.0>  duration:<time>
```

#### Scene Transition Override

```
@transition <type> duration:<time>

Types: fade, dissolve, wave_wash, curtain_fall, ember_scatter,
       snowfall, ink_bleed, light_burst, void_pull
```

#### Divider

```
@divider <style>

Styles: line, ripple, spark, ember, snowflake, wave, ink, none
```

#### Footnote

```
@footnote id:<string> text:"<content>"

Reference in prose: [visible text]{^fn_id}
```

#### Inline Classes

Applied within prose using `[text]{.class}` syntax.

```
{.glow}          — Text glows in the scene's accent color
{.whisper}       — Text renders smaller and more transparent (30% opacity reduction)
{.emphasis}      — Italic + slight letter-spacing increase
{.heavy}         — Heavier weight, slight size increase
{.redacted}      — Text appears struck through / blacked out, tap to reveal
{.fade-in}       — Word appears letter by letter when scrolled into view
{.echo}          — Text followed by a subtle ripple echo effect
{^footnote_id}   — Footnote reference
```

---

## 2.3 Scene System & Visual Grammar

Scenes are the core unit of atmosphere in Lume. Each scene defines a complete visual environment: background gradient, particle system, accent colors, ambient behavior, and sound profile. Moods are modifiers that shift the intensity and palette within a scene.

### Built-in Scenes

#### `forest`
**Concept:** Ancient woodland, filtered light, living silence.

| Property | Value |
|---|---|
| Background gradient | Deep forest black `#030d05` → dark green-black `#071a0b` (radial, origin bottom-left) |
| Secondary gradient | `#0a1f0e` at 30% opacity layered above |
| Particle type | Fireflies / spores |
| Particle color | `#7fff9a` with bloom `#4aff6a` |
| Accent color | `#6eff8c` |
| Glow color | `rgba(74, 255, 106, 0.35)` |
| Text color | `#e8f0ea` |
| Muted text | `rgba(232, 240, 234, 0.72)` |
| Ambient motion | Slow swaying (sine wave, 8s cycle, ±2px) |
| Vignette | Dark green `rgba(3, 13, 5, 0.6)` |

**Mood variants:**

- `contemplative` (default) — particles slow (0.3 opacity, 8s float), ambient barely moves
- `tense` — particles faster (0.7 opacity, 4s float), stronger vignette, background slightly darker
- `hopeful` — particles brighter (0.9 opacity), background brightens slightly toward `#0f2e14`, slight upward drift in typography

---

#### `ocean`
**Concept:** Vast open water, horizon, the weight of distance.

| Property | Value |
|---|---|
| Background gradient | Deep navy `#010820` → midnight blue-black `#00050f` (radial, origin top-right) |
| Secondary gradient | Subtle teal shimmer `#012030` at 20% opacity, animated slow horizontal drift |
| Particle type | Bioluminescent drift / sea foam |
| Particle color | `#7dd9ff` with bloom `#4ac8ff` |
| Accent color | `#5bc8ff` |
| Glow color | `rgba(74, 200, 255, 0.3)` |
| Text color | `#deeef8` |
| Muted text | `rgba(222, 238, 248, 0.70)` |
| Ambient motion | Gentle horizontal sway (cosine wave, 12s cycle, ±3px) |
| Vignette | Deep navy `rgba(1, 8, 32, 0.65)` |

**Mood variants:**

- `vast` (default) — large sparse particles, very slow drift
- `stormy` — particles become streaks (high velocity downward), background shifts to `#000810`, rain fx auto-activated
- `calm` — near-static particles, very slow drift, slightly brighter background `#01122e`

---

#### `fire`
**Concept:** Ember and ash, the aftermath of burning, what survives.

| Property | Value |
|---|---|
| Background gradient | Deep charcoal-red `#140301` → near-black `#0a0100` (radial, origin bottom-center) |
| Secondary gradient | `#200a02` at 40% opacity at bottom |
| Particle type | Embers / ash flakes |
| Particle color | `#ff8c2a` → `#ff4500` gradient per particle |
| Accent color | `#ffab5e` |
| Glow color | `rgba(255, 140, 42, 0.45)` |
| Text color | `#f5e6d8` |
| Muted text | `rgba(245, 230, 216, 0.72)` |
| Ambient motion | Irregular upward flicker (noise-based, 2–5s random cycle) |
| Vignette | Dark red-black `rgba(20, 3, 1, 0.7)` |

**Mood variants:**

- `smoldering` (default) — slow sparse embers, muted palette
- `blazing` — dense fast embers, background brightens to `#250502`, stronger glow on text
- `dying` — very slow, few embers, background near-black `#070100`, almost no motion

---

#### `snow`
**Concept:** Winter silence, everything stilled under white, the pause before something.

| Property | Value |
|---|---|
| Background gradient | Deep cold navy `#080e18` → near-black indigo `#04070f` (radial, origin top-center) |
| Secondary gradient | `#0d1a2e` at 25% at top |
| Particle type | Snowflakes (varied sizes, blur on small ones) |
| Particle color | `#c8e8ff` at 80% opacity |
| Accent color | `#d8eeff` |
| Glow color | `rgba(200, 232, 255, 0.35)` |
| Text color | `#e8eef4` |
| Muted text | `rgba(232, 238, 244, 0.68)` |
| Ambient motion | Gentle downward drift with slow horizontal oscillation (individual per-particle) |
| Vignette | Cold dark `rgba(8, 14, 24, 0.6)` |

**Mood variants:**

- `still` (default) — slow peaceful snowfall, minimal motion
- `blizzard` — dense fast particles, stronger horizontal drift, heavier vignette
- `thaw` — very slow particles, background warms slightly toward `#0e1520`, fewer flakes

---

#### `void`
**Concept:** Psychological space, dreamlike, between worlds.

| Property | Value |
|---|---|
| Background gradient | Pure black `#000000` → deep purple-black `#07020f` (linear, 135°) |
| Secondary gradient | Faint purple shimmer `#1a0030` at 15% opacity, slow rotation |
| Particle type | Stars / dust motes |
| Particle color | `#b89fff` at 60% opacity |
| Accent color | `#c8a8ff` |
| Glow color | `rgba(184, 159, 255, 0.4)` |
| Text color | `#ede8f8` |
| Muted text | `rgba(237, 232, 248, 0.65)` |
| Ambient motion | Very slow drift in all directions (Brownian motion simulation) |
| Vignette | Pure black `rgba(0, 0, 0, 0.75)` |

**Mood variants:**

- `dreamlike` (default) — soft slow particles, subtle shimmer
- `nightmare` — background shifts to red-black `#0f0004`, particles become erratic, stronger vignette
- `awakening` — particles brighten, background slowly lightens, reduced vignette

---

#### `desert`
**Concept:** Vast open heat, ancient stillness, the weight of time and sand.

| Property | Value |
|---|---|
| Background gradient | Deep ochre-black `#1a0e02` → dark sienna `#0f0800` (radial, origin top) |
| Secondary gradient | Warm haze `#241305` at 30% opacity |
| Particle type | Sand particles / dust haze |
| Particle color | `#d4a85a` at 50% opacity |
| Accent color | `#e8bc6a` |
| Glow color | `rgba(212, 168, 90, 0.35)` |
| Text color | `#f0e8d8` |
| Muted text | `rgba(240, 232, 216, 0.70)` |
| Ambient motion | Slow rightward drift, occasional gusts |
| Vignette | Warm dark `rgba(26, 14, 2, 0.65)` |

---

#### `city`
**Concept:** Urban night, neon on wet pavement, the hum of millions of lives.

| Property | Value |
|---|---|
| Background gradient | Urban dark `#080810` → near-black `#040408` (radial, origin center) |
| Secondary gradient | Scattered neon blur `#1a0820` at 20% opacity |
| Particle type | Rain streaks / light bokeh |
| Particle color | Mixed: `#ff6090` (30%), `#60b0ff` (40%), `#ffe060` (30%) |
| Accent color | `#ff6090` |
| Glow color | `rgba(255, 96, 144, 0.35)` |
| Text color | `#f0e8f8` |
| Muted text | `rgba(240, 232, 248, 0.68)` |
| Ambient motion | Rain downward fast with slight left drift |
| Vignette | `rgba(8, 8, 16, 0.7)` |

---

#### `dawn`
**Concept:** The first light, hope, everything about to begin.

| Property | Value |
|---|---|
| Background gradient | Deep rose-black `#140608` → warm dark `#0e0804` (radial, horizon) |
| Secondary gradient | Golden horizon bloom `#3d1a04` at 35% opacity at bottom |
| Particle type | Light motes / pollen |
| Particle color | `#ffcf7a` at 60% opacity |
| Accent color | `#ffd880` |
| Glow color | `rgba(255, 207, 122, 0.4)` |
| Text color | `#f8ede0` |
| Muted text | `rgba(248, 237, 224, 0.72)` |
| Ambient motion | Slow upward drift, warm and gentle |
| Vignette | `rgba(20, 6, 8, 0.5)` |

---

### Custom Scene Declaration

Authors can define custom scenes in front matter:

```yaml
custom_scenes:
  - id: cathedral
    label: "Cathedral"
    bg_gradient:
      type: radial
      origin: [50%, 80%]
      stops:
        - color: "#0a0810"
          position: 0%
        - color: "#050408"
          position: 100%
    overlay_gradient:
      color: "#1a1430"
      opacity: 0.25
    particle:
      type: dust
      color: "#c8b8ff"
      bloom_color: "#a090e8"
      density: 40
      size_range: [1, 3]
      speed_range: [0.1, 0.4]
      direction: up
      drift: random
    accent_color: "#b8a8ff"
    glow_color: "rgba(184, 168, 255, 0.35)"
    text_color: "#ede8f8"
    muted_text_color: "rgba(237, 232, 248, 0.68)"
    ambient_motion:
      type: sine
      amplitude: 1.5
      period: 10000
    vignette_color: "rgba(10, 8, 16, 0.65)"
```

---

## 2.4 Color Gradient Palette

This section defines all named gradients available as values in LumeDown directives. These can be referenced by name in `@fx` directives and custom scene declarations.

### Background Gradients (Named)

| Name | Start Color | End Color | Type | Angle/Origin |
|------|------------|-----------|------|-------------|
| `forest-deep` | `#030d05` | `#071a0b` | radial | bottom-left |
| `ocean-deep` | `#010820` | `#00050f` | radial | top-right |
| `fire-deep` | `#140301` | `#0a0100` | radial | bottom-center |
| `snow-deep` | `#080e18` | `#04070f` | radial | top-center |
| `void-deep` | `#000000` | `#07020f` | linear | 135° |
| `desert-deep` | `#1a0e02` | `#0f0800` | radial | top |
| `city-deep` | `#080810` | `#040408` | radial | center |
| `dawn-deep` | `#140608` | `#0e0804` | radial | bottom |
| `blood-deep` | `#120003` | `#080001` | radial | center |
| `ice-deep` | `#040c18` | `#020608` | radial | top |
| `gold-deep` | `#181004` | `#0c0801` | radial | center |
| `storm-deep` | `#060812` | `#030408` | linear | 180° |

### Accent Palette (Full Spectrum)

These are used for `.glow` inline effects, particle colors, and `@fx flash` directives.

| Name | Hex | RGB | Use Context |
|------|-----|-----|-------------|
| `lume-green` | `#6eff8c` | `110, 255, 140` | Forest, nature, life |
| `lume-teal` | `#5bc8ff` | `91, 200, 255` | Ocean, water, sky |
| `lume-ember` | `#ffab5e` | `255, 171, 94` | Fire, warmth, danger |
| `lume-frost` | `#d8eeff` | `216, 238, 255` | Snow, cold, clarity |
| `lume-violet` | `#c8a8ff` | `200, 168, 255` | Void, mystery, dream |
| `lume-gold` | `#ffd880` | `255, 216, 128` | Dawn, hope, treasure |
| `lume-sand` | `#e8bc6a` | `232, 188, 106` | Desert, ancient, dry |
| `lume-neon-pink` | `#ff6090` | `255, 96, 144` | City, urban, electric |
| `lume-blood` | `#ff4040` | `255, 64, 64` | Danger, violence, passion |
| `lume-ice` | `#a8d8ff` | `168, 216, 255` | Ice, frozen, crystalline |
| `lume-silver` | `#c8d0d8` | `200, 208, 216` | Moonlight, neutral, metal |
| `lume-shadow` | `#484058` | `72, 64, 88` | Shadow, hidden, depth |

### Glow Intensity Levels

Each accent color has defined glow levels used by the renderer:

```
Level 0 (none):    opacity 0.0
Level 1 (subtle):  opacity 0.20, blur 8px
Level 2 (soft):    opacity 0.35, blur 14px (default for {.glow})
Level 3 (bright):  opacity 0.55, blur 20px
Level 4 (blazing): opacity 0.80, blur 30px
```

---

## 2.5 Particle System Spec

Each scene has a defined particle system. The renderer must implement this spec precisely.

### Particle Types

#### `firefly` (used by: forest)
```
shape:          circle
size_range:     [2px, 4px]
opacity_range:  [0.4, 0.9]
speed_range:    [0.3, 0.8] (units per second, upward)
drift:          sine wave, amplitude 15–40px, period 3–7s (random per particle)
flicker:        opacity sine wave, amplitude 0.3, period 1.5–3s
spawn_rate:     1 per 600ms (contemplative), 1 per 300ms (tense)
max_particles:  40
color:          #7fff9a base, #4aff6a bloom (3px blur)
lifetime:       6–12s
```

#### `sea_drift` (used by: ocean)
```
shape:          elongated ellipse (3:1 ratio), slight blur
size_range:     [2px, 6px] width
opacity_range:  [0.3, 0.7]
speed_range:    [0.1, 0.5] (very slow, mostly horizontal)
drift:          slow Lissajous pattern
flicker:        gentle opacity wave
spawn_rate:     1 per 800ms
max_particles:  35
color:          #7dd9ff base, #4ac8ff bloom (4px blur)
lifetime:       8–16s
```

#### `ember` (used by: fire)
```
shape:          small circle with streak trail (4px trail length)
size_range:     [1.5px, 3.5px]
opacity_range:  [0.5, 1.0]
speed_range:    [1.0, 3.0] (fast, upward with turbulence)
drift:          Perlin noise, strength 20–60px horizontal
flicker:        rapid opacity flicker (0.2–1.0, 100–300ms)
spawn_rate:     1 per 200ms (smoldering), 1 per 80ms (blazing)
max_particles:  60
color:          gradient per particle: #ff8c2a (base) → #ff4500 (tip)
lifetime:       2–5s
death:          fade out + shrink over 300ms
```

#### `snowflake` (used by: snow)
```
shape:          circle (small) or 6-pointed star SVG path (large, 20% chance)
size_range:     [1.5px, 5px]
opacity_range:  [0.4, 0.85]
speed_range:    [0.4, 1.2] (downward)
drift:          sine wave horizontal, amplitude 10–30px, period 4–10s
rotation:       slow, 1–4 deg/s (clockwise or counter random)
spawn_rate:     1 per 300ms (still), 1 per 80ms (blizzard)
max_particles:  80
color:          #c8e8ff
lifetime:       5–12s
death:          fade to transparent over 500ms at bottom
```

#### `void_dust` (used by: void)
```
shape:          circle, slight gaussian blur (1–2px)
size_range:     [1px, 3px]
opacity_range:  [0.2, 0.6]
speed_range:    [0.05, 0.25] (Brownian motion, all directions)
drift:          random walk with slow attraction toward mouse/touch point
spawn_rate:     1 per 1000ms
max_particles:  50
color:          #b89fff at varying opacity
lifetime:       10–20s
```

#### `sand` (used by: desert)
```
shape:          elongated ellipse (5:1 ratio), horizontal
size_range:     [1px, 3px] height
opacity_range:  [0.2, 0.5]
speed_range:    [0.5, 2.0] (rightward mostly)
drift:          Perlin noise, occasional gust bursts (speed ×3 for 500ms)
spawn_rate:     1 per 400ms
max_particles:  70
color:          #d4a85a at 50% opacity
lifetime:       3–8s
```

#### `rain` (used by: city, stormy ocean)
```
shape:          thin line (1px width, 8–16px height), slight angle
size_range:     [8px, 16px] length
opacity_range:  [0.3, 0.6]
speed_range:    [8.0, 14.0] (fast, downward-left)
drift:          consistent slight left bias
spawn_rate:     1 per 30ms
max_particles:  200
color:          #c8d8e8 at 40% opacity
lifetime:       0.5–1.5s
```

#### `light_mote` (used by: dawn, cathedral)
```
shape:          circle with large soft bloom (10px blur)
size_range:     [2px, 5px]
opacity_range:  [0.3, 0.7]
speed_range:    [0.2, 0.6] (gentle upward)
drift:          lazy sine, amplitude 20–50px, period 6–12s
flicker:        slow opacity wave, +/-0.2 amplitude, 3–6s period
spawn_rate:     1 per 700ms
max_particles:  30
color:          #ffcf7a at varying opacity
lifetime:       8–18s
```

---

## 2.6 Animation System

### Chapter Transition Animations

All transitions must complete in under 1200ms. Interruption (user taps next chapter mid-transition) must be handled gracefully — snap to end state immediately.

#### `fade`
- Outgoing chapter: opacity 1.0 → 0.0 over 600ms, easing `easeInCubic`
- Incoming chapter: opacity 0.0 → 1.0 over 600ms, easing `easeOutCubic`
- Background: cross-fade simultaneously

#### `dissolve`
- Outgoing chapter: opacity 1.0 → 0.0, blur 0 → 8px over 700ms
- Incoming chapter: opacity 0.0 → 1.0, blur 8px → 0 over 700ms
- Offset: incoming starts 200ms after outgoing begins

#### `wave_wash`
- A horizontal wave (sinusoidal distortion) sweeps left-to-right across the screen
- Behind the wave: outgoing content fades
- Ahead of the wave: incoming content reveals
- Duration: 900ms, easing `easeInOutSine`
- Wave amplitude: 20px, wave width: 80px

#### `curtain_fall`
- A vertical panel drops from top to bottom (scene accent color, 85% opacity)
- Outgoing content hidden behind curtain at 50% mark
- Curtain rises to reveal incoming content
- Duration: 1100ms, split: 600ms down, 500ms up

#### `ember_scatter`
- Outgoing content: particles (ember type) accelerate and scatter upward-outward
- Content fades as particles scatter over 800ms
- New scene fades in from below as embers clear
- Only available as transition out of fire scenes (or into fire scenes)

#### `snowfall`
- White-tinted particles flood downward, covering outgoing content over 700ms
- At peak coverage (100%), incoming content is revealed as particles continue past
- Particles clear over 400ms
- Only appropriate for snow scenes

#### `ink_bleed`
- Dark ink-like shape expands from a point (random position, weighted toward center)
- Covers outgoing content over 600ms using a circle-expand clip
- New content revealed from same origin as ink contracts
- Duration: 1200ms total

#### `light_burst`
- A flash of the incoming scene's accent color from screen center
- Expands to fill screen (600ms)
- Fades as incoming content fades in (400ms)
- Total: 800ms

#### `void_pull`
- Outgoing content appears to be sucked toward screen center (scale 1.0 → 0.0, opacity 1.0 → 0.0)
- 500ms, easing `easeInBack`
- Incoming content scales from 0 → 1 (350ms, starting at 300ms)

### Text Reveal Animations

These govern how prose text appears when a chapter loads or is scrolled into view.

#### Paragraph reveal (default)
```
Each paragraph enters sequentially:
  - opacity: 0 → 1, duration 500ms, easing easeOutQuart
  - translateY: 16px → 0, same duration
  - Stagger between paragraphs: 120ms
  - Heading: enters first, translateY 20px → 0, 600ms
```

#### `letter_cascade` (applied via `@fx text_reveal letter_cascade`)
```
Each letter in the paragraph animates individually:
  - opacity 0 → 1, duration 80ms per letter
  - stagger: 25ms between letters
  - easing: easeOutExpo
  - Total reveal time capped at 3000ms (speed scales for long paragraphs)
```

#### `word_drift` (applied via `@fx text_reveal word_drift`)
```
Each word drifts in from a random Y offset (8–20px, random direction):
  - opacity 0 → 1, translateY offset → 0
  - duration: 400ms per word
  - stagger: 60ms between words
  - easing: easeOutCubic
```

#### `typewriter` (applied via `@fx text_reveal typewriter`)
```
Characters appear one by one with a blinking cursor:
  - 30ms per character
  - cursor: 2px wide, accent color, blinks at 500ms interval
  - cursor removed when paragraph complete
```

### Word-Level Effects

#### `{.glow}` implementation
```
Text shadow: 0 0 8px <accent_color at 35%>, 0 0 20px <accent_color at 20%>
Subtle brightness pulse: brightness 1.0 → 1.15 → 1.0, period 3s, easing sine
```

#### `{.redacted}` implementation
```
Initial: text covered by a filled rect (accent color darkened 60%), border-radius 2px
On tap/click: rect slides right and fades (translate X 0 → 100%, opacity 1 → 0, 350ms)
Text fades in behind it simultaneously
```

#### `{.echo}` implementation
```
After text renders, a ghost duplicate appears at 15% opacity
Ghost translates 4px right and 2px up over 600ms while fading to 0
Repeat once (two echoes total, second starting 200ms after first)
```

### Ambient Animation

The background is never fully static. All scenes have a persistent ambient animation layer:

```
Floating layer: a second gradient layer (same palette, 15% opacity) animates:
  - slow circular drift, 30–60s full cycle
  - This creates the impression of light moving through an environment

Particle container: gentle breathing scale (1.0 → 1.02 → 1.0, 8s cycle)
  - Creates impression that the whole scene is alive

Vignette: subtle pulsing (opacity ±5% around base value, 12s cycle)
```

---

## 2.7 Typography System

### Font Stack Priority

1. **Author-specified font** (embedded WOFF2 in assets/fonts/)
2. **Platform serif** (Georgia on iOS/macOS, Noto Serif on Android, Times New Roman on Windows)
3. **System fallback**

### Default Fonts

| Element | Font | Weight | Size | Line Height |
|---------|------|--------|------|-------------|
| Chapter heading | Playfair Display | 400 | 28sp | 1.3 |
| Section heading | Playfair Display | 400 (italic) | 20sp | 1.4 |
| Body prose | Lora | 400 | 17sp | 1.9 |
| Inline emphasis | Lora | 400 italic | inherit | inherit |
| Beat/pause | — | — | — | — |
| Chapter badge | System sans | 500 | 11sp | — |
| Footnote | Lora | 400 | 14sp | 1.7 |

### Readable Width

Maximum prose width: **640px / 640dp**. Centered. This is non-negotiable — longer line lengths destroy readability.

### Font Size Scaling

The reader app exposes a font size control (80% to 150% of base). All `sp` values scale linearly. Line heights remain proportional. Heading sizes scale at 70% the rate of body text (they should not grow as aggressively).

---

## 2.8 .lume Bundle Schema (JSON)

### manifest.json

```json
{
  "lume_version": "1.0",
  "format": "lume",
  "metadata": {
    "id": "uuid-v4",
    "title": "The Quiet Geography",
    "author": "Elara Voss",
    "language": "en",
    "description": "A story about silence and its geographies.",
    "publisher": "Independent",
    "published_date": "2025-06-01",
    "isbn": "optional",
    "tags": ["literary fiction", "nature", "contemplative"],
    "reading_time_minutes": 240
  },
  "cover": "cover.webp",
  "fonts": {
    "body": {
      "name": "Lora",
      "file": "assets/fonts/Lora-Regular.woff2",
      "weight": 400
    },
    "heading": {
      "name": "Playfair Display",
      "file": "assets/fonts/PlayfairDisplay-Regular.woff2",
      "weight": 400
    }
  },
  "chapters": [
    {
      "id": "ch_01",
      "title": "The Forest Remembers",
      "order": 1,
      "file": "content/chapter_01.json",
      "scene": "forest",
      "mood": "contemplative",
      "word_count": 2840,
      "reading_time_minutes": 11
    }
  ],
  "custom_scenes": [],
  "settings": {
    "default_font_size": 100,
    "default_ambient_volume": 0.3,
    "allow_particle_disable": true,
    "allow_animation_disable": true
  }
}
```

### content/chapter_01.json

```json
{
  "id": "ch_01",
  "title": "The Forest Remembers",
  "scene": "forest",
  "mood": "contemplative",
  "transition_in": "fade",
  "transition_out": "dissolve",
  "ambient_audio": null,
  "ambient_volume": 0.3,
  "blocks": [
    {
      "type": "heading",
      "level": 1,
      "text": "The Forest Remembers",
      "reveal": "default"
    },
    {
      "type": "paragraph",
      "spans": [
        { "type": "text", "content": "She had not spoken in " },
        { "type": "styled", "content": "three years", "classes": ["glow"] },
        { "type": "text", "content": ". Not since the fire." }
      ],
      "reveal": "default"
    },
    {
      "type": "beat",
      "style": "pause",
      "duration_ms": 800
    },
    {
      "type": "paragraph",
      "spans": [
        { "type": "text", "content": "Every tree held a version of silence she had not yet learned to read." }
      ],
      "reveal": "default"
    },
    {
      "type": "fx",
      "effect": "rumble",
      "params": {
        "intensity": "light",
        "duration_ms": 2000
      }
    },
    {
      "type": "divider",
      "style": "ripple"
    }
  ]
}
```

### Block Types Reference

| `type` | Description |
|--------|-------------|
| `heading` | Chapter or section heading. `level`: 1 or 2. |
| `paragraph` | Body text. Contains `spans` array. |
| `beat` | Pacing beat. `style`: pause, breathe, heartbeat. |
| `fx` | Environmental effect. `effect` + `params`. |
| `divider` | Visual section break. `style`: line, ripple, spark, ember, snowflake, wave, ink, none. |
| `footnote_ref` | Inline footnote reference. |
| `image` | Inline image. `src` references assets/images/. |

### Span Types Reference

| `type` | Description |
|--------|-------------|
| `text` | Plain text string. |
| `styled` | Text with classes applied (glow, whisper, emphasis, etc.). |
| `em` | Italic text. |
| `strong` | Bold text (use sparingly in literary prose). |
| `footnote` | Footnote reference — `id` links to manifest's footnote list. |

---

## 2.9 Compiler Pipeline

The Lume compiler (`lumec`) converts `.lmd` files to a `.lume` bundle.

### Pipeline Steps

```
1. PARSE FRONT MATTER
   Input:  .lmd file
   Output: Book metadata object, list of custom scenes
   Tool:   YAML parser

2. TOKENIZE LUMEDOWN
   Input:  .lmd chapter content (after front matter)
   Output: Token stream
   Tokens: TEXT, DIRECTIVE, INLINE_STYLE, HEADING, PARAGRAPH_BREAK, CHAPTER_BREAK

3. PARSE TOKENS → AST
   Input:  Token stream
   Output: Abstract Syntax Tree
   Nodes:  BookNode > ChapterNode > BlockNode > SpanNode

4. VALIDATE
   - All scene references exist (built-in or custom_scenes)
   - All mood references exist for referenced scenes
   - All asset references exist on disk
   - All footnote IDs are defined before being referenced
   - Duration strings are valid (e.g., "800ms", "1.2s")
   - Particle density + max_particles within performance limits
   Errors: Fail with line number and message
   Warnings: Non-fatal (e.g., very high particle density)

5. COMPILE CHAPTERS
   Input:  ChapterNode[]
   Output: chapter_XX.json for each chapter
   Process: Walk AST, serialize blocks and spans to JSON schema

6. PROCESS ASSETS
   - Copy referenced images to assets/images/
   - Validate image formats (WebP, PNG, JPEG allowed)
   - Copy referenced audio to assets/audio/ (OGG only)
   - Validate audio file sizes (max 2MB per file)
   - Copy referenced font files to assets/fonts/ (WOFF2 only)

7. GENERATE MANIFEST
   Input:  Book metadata, chapter list, asset inventory
   Output: manifest.json

8. BUNDLE
   Input:  manifest.json, content/*.json, assets/**
   Output: <book-title>.lume (ZIP archive)
   Compression: DEFLATE, maximum compression for JSON/text, store for fonts
```

### CLI Usage

```bash
# Compile a single .lmd file
lumec compile book.lmd --output ./dist/

# Compile with verbose logging
lumec compile book.lmd --verbose

# Validate only (no output)
lumec validate book.lmd

# Inspect a .lume bundle
lumec inspect book.lume

# Extract a .lume bundle to directory
lumec extract book.lume --output ./extracted/
```

### Recommended Implementation: TypeScript / Node.js

The compiler is a Node.js CLI tool published as an npm package (`@lume/compiler`). TypeScript is strongly recommended for the AST types.

---

# Part II — The Lume Reader App

## 3.1 App Overview & Platforms

The Lume Reader is the reference implementation for opening and reading `.lume` files. It is the primary consumer-facing product of the Lume ecosystem.

**Target platforms:**
- Android 8.0+ (API 26+)
- iOS 15+
- macOS 12+ (Apple Silicon + Intel)
- Windows 10 21H2+

**Web Reader** (separate deliverable, same codebase via Flutter Web):
- A browser-based reader at `lume.app/read` or similar
- Drag-and-drop a `.lume` file to open
- Full feature parity with native apps for rendering
- No library sync (reading state is local session only on web)

---

## 3.2 Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| UI Framework | Flutter 3.x (Dart) | Cross-platform, 60fps canvas, strong animation APIs |
| State Management | Riverpod 2.x | Provider + async state, testable |
| Local Database | Drift (SQLite) | Reading progress, library, bookmarks |
| File Parsing | dart:archive (ZIP) + dart:convert (JSON) | Native, no extra deps |
| Animation | Flutter `AnimationController` + custom painter | Fine-grained control |
| Particle System | Custom `CustomPainter` on `Canvas` | Only way to hit perf targets |
| Audio | just_audio | Cross-platform, low latency |
| File Picking | file_picker | Cross-platform file open dialog |
| Deep Links | app_links | `.lume` file association |
| Fonts | google_fonts + custom WOFF2 via font_loader | Flexibility |
| Settings | shared_preferences | Simple key-value |

---

## 3.3 Architecture

The app follows **Clean Architecture** with three layers. This mirrors the structure used by Tether — same pattern, apply it directly.

```
lib/
├── main.dart
├── app/
│   └── router.dart                  # GoRouter setup
├── core/
│   ├── theme/
│   │   ├── app_theme.dart
│   │   └── lume_colors.dart         # All color constants
│   ├── utils/
│   │   ├── lume_parser.dart         # .lume bundle parser
│   │   └── duration_utils.dart
│   └── error/
│       └── failures.dart
├── features/
│   ├── library/
│   │   ├── data/
│   │   │   ├── datasources/
│   │   │   │   └── library_local_ds.dart
│   │   │   ├── models/
│   │   │   │   └── book_model.dart
│   │   │   └── repositories/
│   │   │       └── library_repository_impl.dart
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   │   └── book.dart
│   │   │   ├── repositories/
│   │   │   │   └── library_repository.dart
│   │   │   └── usecases/
│   │   │       ├── add_book.dart
│   │   │       ├── get_library.dart
│   │   │       └── delete_book.dart
│   │   └── presentation/
│   │       ├── screens/
│   │       │   └── library_screen.dart
│   │       ├── widgets/
│   │       │   └── book_card.dart
│   │       └── providers/
│   │           └── library_provider.dart
│   ├── reader/
│   │   ├── data/
│   │   │   ├── models/
│   │   │   │   ├── chapter_model.dart
│   │   │   │   ├── block_model.dart
│   │   │   │   └── span_model.dart
│   │   │   └── repositories/
│   │   │       └── reader_repository_impl.dart
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   │   ├── chapter.dart
│   │   │   │   ├── book_manifest.dart
│   │   │   │   └── reading_progress.dart
│   │   │   ├── repositories/
│   │   │   │   └── reader_repository.dart
│   │   │   └── usecases/
│   │   │       ├── load_chapter.dart
│   │   │       ├── save_progress.dart
│   │   │       └── get_progress.dart
│   │   └── presentation/
│   │       ├── screens/
│   │       │   ├── reader_screen.dart
│   │       │   └── chapter_transition_screen.dart
│   │       ├── widgets/
│   │       │   ├── prose_block.dart
│   │       │   ├── heading_block.dart
│   │       │   ├── divider_block.dart
│   │       │   ├── beat_block.dart
│   │       │   └── inline_span_builder.dart
│   │       └── providers/
│   │           ├── reader_provider.dart
│   │           └── chapter_provider.dart
│   ├── atmosphere/
│   │   ├── scene_config.dart        # Scene definitions (mirrors Part I §2.3)
│   │   ├── particle_system.dart     # CustomPainter-based particle engine
│   │   ├── ambient_layer.dart       # Background gradient + motion
│   │   ├── vignette_layer.dart
│   │   └── fx_controller.dart       # @fx directive handler
│   └── settings/
│       ├── screens/
│       │   └── settings_screen.dart
│       └── providers/
│           └── settings_provider.dart
└── shared/
    └── widgets/
        └── lume_scaffold.dart
```

---

## 3.4 Screen Inventory

### 1. Splash Screen (`/`)
- Lume wordmark centered, book-paper white on deep near-black
- Subtle upward-drifting light mote particles (5 particles max)
- Auto-advances after 1.8s or when app state is ready
- No skip button

### 2. Library Screen (`/library`)
- **Empty state:** Centered illustration of an open book with ambient glow, "Your library is empty" message, large "Open a .lume file" button
- **Populated state:** Vertical list of book cards
- **Book card:** Cover thumbnail (80×120dp), title, author, last read chapter, reading progress bar (thin, accent color), format badge
- **Header:** "Library" wordmark left, settings icon right, import button (+ icon) right
- **Import flow:** Tapping + opens file picker filtered to `.lume` extension, on select: validates file, copies to app documents directory, adds to library, navigates to book detail
- **Long press / swipe left on card:** Shows delete option

### 3. Book Detail Screen (`/library/:bookId`)
- **Cover section:** Full-width cover image with gradient overlay (bottom to transparent), title and author overlaid
- **Scene preview:** Small animated preview of the book's first chapter scene (reduced particle density, 30% of full effect) — gives the reader a taste of the atmosphere
- **Chapter list:** Scrollable list, each chapter shows title, reading time estimate, completion indicator
- **Reading progress:** Overall percentage, last read chapter, estimated time remaining
- **Start/Continue button:** Prominent, navigates to reader at last position

### 4. Reader Screen (`/reader/:bookId/:chapterId`)

This is the core screen. All rendering happens here.

**Layer stack (bottom to top):**
```
1. AtmosphereLayer         — Background gradient + overlay gradient
2. ParticleLayer           — CustomPainter particle system
3. AmbientMotionLayer      — Subtle scene motion (sine/noise)
4. VignetteLayer           — Edge darkening
5. ProseLayer              — Scrollable prose content
6. FXLayer                 — @fx effects (rumble, flash, etc.) — transparent, overlaid
7. UILayer                 — Chapter nav, progress, settings panel
```

**UI elements (UILayer):**
- Top bar (hidden by default, appears on single tap): back arrow, chapter title, chapter X/N count, settings gear
- Bottom bar (hidden by default): chapter progress bar (thin), previous/next chapter arrows
- Single tap: toggle UI visibility (fade in/out, 250ms)
- Double tap: nothing (reserved for future)
- Swipe left/right: previous/next chapter (with transition animation)
- Swipe up: scroll (native scroll on prose)

### 5. Chapter Transition Screen

A full-screen layer that animates between chapters. Sits above the reader screen during transitions. Auto-dismisses when transition completes.

### 6. Settings Screen (`/settings`)

**Reading preferences:**
- Font size slider (80% to 150%)
- Font choice (book default / Lora / Merriweather / Georgia / System)
- Line spacing (compact / normal / relaxed)

**Atmosphere:**
- Particle effects toggle (on / reduced / off)
- Ambient animations toggle (on / off)
- Ambient audio toggle + master volume slider (0–100%)
- Transition animations (full / reduced / fade only)

**Display:**
- Auto-brightness adaptation (dim screen slightly in dark scenes)
- Screen wake lock during reading (on/off)

**Accessibility:**
- Respect system reduced motion (always on, non-toggleable — this is automatic)
- High contrast text mode (increases text opacity to 100%, removes glow effects)
- Font weight boost (+1 weight step for readability)

### 7. Onboarding Flow (first launch only)

3 screens, swipeable:
1. "Reading, reimagined." — animated scene preview cycling through forest/ocean/fire/snow
2. "Open any .lume file." — file picker demo illustration
3. "Your library, beautifully." — library screen screenshot

---

## 3.5 Rendering Engine

### Prose Rendering

Each chapter's `blocks` array is rendered as a `ListView` of widgets. The ListView is inside the `ProseLayer` which sits on top of the atmosphere layers.

The prose layer must be **fully transparent** — `backgroundColor: Colors.transparent` — so the atmosphere shows through.

**Block → Widget mapping:**

```dart
Widget buildBlock(Block block) {
  return switch (block.type) {
    'heading'   => HeadingBlock(block: block),
    'paragraph' => ProseBlock(block: block),
    'beat'      => BeatBlock(block: block),
    'fx'        => FxTrigger(block: block),   // invisible, triggers FXController
    'divider'   => DividerBlock(block: block),
    'image'     => ImageBlock(block: block),
    _           => const SizedBox.shrink(),
  };
}
```

**ProseBlock — inline span rendering:**

Use `TextSpan` with `WidgetSpan` for styled elements.

```dart
TextSpan buildSpan(Span span, SceneConfig scene) {
  return switch (span.type) {
    'text'   => TextSpan(text: span.content, style: proseStyle),
    'styled' => buildStyledSpan(span, scene),
    'em'     => TextSpan(text: span.content, style: proseStyle.copyWith(fontStyle: FontStyle.italic)),
    'strong' => TextSpan(text: span.content, style: proseStyle.copyWith(fontWeight: FontWeight.w600)),
    _        => TextSpan(text: span.content),
  };
}
```

For `.glow` spans: use a `Shadow` in the `TextStyle`:
```dart
shadows: [
  Shadow(color: scene.accentColor.withOpacity(0.35), blurRadius: 14),
  Shadow(color: scene.accentColor.withOpacity(0.20), blurRadius: 24),
]
```

### Scroll Reveal Animation

Wrap each block in a `ScrollRevealWrapper` that uses a `ScrollController` + `RenderBox.localToGlobal` to detect when the block enters the viewport. On enter: trigger the reveal animation defined by the chapter's reveal style.

```dart
class ScrollRevealWrapper extends StatefulWidget {
  final Widget child;
  final Duration delay;
  final RevealStyle style;
  // ...
}
```

The reveal controller should check position on every scroll frame using a `NotificationListener<ScrollNotification>` at the `ProseLayer` level, not per-block. Iterate all registered block keys and trigger those that are newly visible.

---

## 3.6 Animation Implementation

### Atmosphere Layer

Implement as a `StatefulWidget` with an `AnimationController` (vsync'd, `duration: Duration(seconds: 60)`, repeat: true).

The animated gradient layer uses an `AnimatedBuilder` wrapping a `CustomPaint`:

```dart
class AmbientLayer extends StatefulWidget {
  final SceneConfig scene;
}

class _AmbientLayerState extends State<AmbientLayer> with TickerProviderStateMixin {
  late AnimationController _driftController;
  late AnimationController _vignetteController;

  @override
  void initState() {
    super.initState();
    _driftController = AnimationController(
      vsync: this,
      duration: Duration(seconds: widget.scene.driftPeriodSeconds),
    )..repeat();
    _vignetteController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 12),
    )..repeat(reverse: true);
  }

  // ...
}
```

### Particle System

Implement as a `CustomPainter` with `shouldRepaint: true` always. The particle state is managed in a `ParticleSystemController` class that updates via a `Ticker` (not `AnimationController` — use `createTicker(onTick)` for maximum control).

```dart
class ParticleSystemController {
  final List<Particle> _particles = [];
  final ParticleConfig config;
  late final Ticker _ticker;
  VoidCallback? onUpdate;

  void start(TickerProvider vsync) {
    _ticker = vsync.createTicker(_onTick)..start();
  }

  void _onTick(Duration elapsed) {
    _updateParticles(elapsed);
    _spawnIfNeeded(elapsed);
    onUpdate?.call();
  }

  void _updateParticles(Duration elapsed) {
    final dt = elapsed.inMicroseconds / 1e6; // seconds
    for (final p in _particles) {
      p.update(dt);
    }
    _particles.removeWhere((p) => p.isDead);
  }
}
```

Each `Particle` has:
```dart
class Particle {
  Offset position;
  Offset velocity;
  double size;
  double opacity;
  double rotation;
  double age;
  double lifetime;
  Color color;
  ParticleType type;

  void update(double dt) {
    age += dt;
    position += velocity * dt;
    // Apply drift based on type (sine, noise, brownian)
    opacity = _computeOpacity();
    rotation += rotationSpeed * dt;
  }

  bool get isDead => age >= lifetime;
}
```

**Draw call in CustomPainter:**
```dart
@override
void paint(Canvas canvas, Size size) {
  for (final p in controller.particles) {
    final paint = Paint()
      ..color = p.color.withOpacity(p.opacity)
      ..maskFilter = p.type.bloomRadius > 0
          ? MaskFilter.blur(BlurStyle.normal, p.type.bloomRadius)
          : null;

    canvas.save();
    canvas.translate(p.position.dx, p.position.dy);
    canvas.rotate(p.rotation);
    canvas.drawCircle(Offset.zero, p.size / 2, paint);
    canvas.restore();
  }
}
```

> **Performance note:** `MaskFilter.blur` (bloom) is expensive. Only apply it to particles when total particle count < 30. For dense systems (rain, blizzard), disable blur entirely and reduce to a simple `drawLine` or `drawRect` call.

### FX Controller

`FxController` is a `ChangeNotifier` that receives `FxBlock` objects from the reader and plays the effects.

```dart
class FxController extends ChangeNotifier {
  FxState? _activeEffect;

  void trigger(FxBlock fx) {
    _activeEffect = FxState.fromBlock(fx);
    notifyListeners();
    // Auto-clear after duration
    Future.delayed(fx.duration, () {
      _activeEffect = null;
      notifyListeners();
    });
  }
}
```

Effects are rendered in the `FXLayer` which sits above the prose:

| Effect | Implementation |
|--------|----------------|
| `rumble` | `Transform.translate` with a rapidly oscillating offset driven by `sin(time * 60) * intensity` |
| `flash` | `ColorFiltered` overlay fading in and out |
| `wind` | Horizontal translate on prose content + particle drift increase |
| `fog` | `BackdropFilter` with a soft blur, gradually increasing/decreasing |
| `vignette` | Additional vignette layer with animated opacity |
| `pulse` | Scene-wide scale animation on the atmosphere layer |
| `ripple` | `CustomPaint` drawing expanding concentric circles from origin |
| `shockwave` | `CustomPaint` + `ClipPath` distortion effect |
| `dim` | Full-screen semi-transparent overlay |

---

## 3.7 File Handling & Deep Links

### File Association Registration

**Android (`AndroidManifest.xml`):**
```xml
<intent-filter>
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <data android:mimeType="application/octet-stream" />
  <data android:pathPattern=".*\\.lume" />
</intent-filter>
```

**iOS (`Info.plist`):**
```xml
<key>CFBundleDocumentTypes</key>
<array>
  <dict>
    <key>CFBundleTypeName</key>
    <string>Lume Book</string>
    <key>LSItemContentTypes</key>
    <array>
      <string>com.lume.lumeformat</string>
    </array>
    <key>CFBundleTypeRole</key>
    <string>Viewer</string>
  </dict>
</array>
```

**macOS:** Register UTI `com.lume.lumeformat` in `macos/Runner/Info.plist` with the `.lume` extension.

**Windows:** Register in `windows/runner/Runner.rc` and add a registry entry for `.lume` extension via an installer script (Inno Setup or NSIS).

### File Import Flow

```
1. User opens .lume file from OS / file picker
2. App receives file path via app_links or file_picker result
3. LumeParser.validate(path) — check ZIP structure + manifest schema
   → On failure: show error dialog with specific reason
4. Copy file to app documents directory:
   final destPath = await getApplicationDocumentsDirectory();
   File(path).copy('$destPath/library/${bookId}.lume');
5. Parse manifest.json → BookManifest entity
6. Insert BookModel into Drift database
7. Navigate to BookDetailScreen
```

### LumeParser

```dart
class LumeParser {
  static Future<BookManifest> parse(String filePath) async {
    final bytes = await File(filePath).readAsBytes();
    final archive = ZipDecoder().decodeBytes(bytes);

    // Extract and parse manifest
    final manifestFile = archive.findFile('manifest.json');
    if (manifestFile == null) throw LumeParseException('Missing manifest.json');
    final manifest = jsonDecode(utf8.decode(manifestFile.content));

    return BookManifest.fromJson(manifest);
  }

  static Future<Chapter> loadChapter(String filePath, String chapterId) async {
    final bytes = await File(filePath).readAsBytes();
    final archive = ZipDecoder().decodeBytes(bytes);

    final chapterFile = archive.findFile('content/$chapterId.json');
    if (chapterFile == null) throw LumeParseException('Chapter not found: $chapterId');
    final chapter = jsonDecode(utf8.decode(chapterFile.content));

    return Chapter.fromJson(chapter);
  }
}
```

---

## 3.8 Reader UX Interactions

### Scroll Behavior

- Prose scrolls vertically with `physics: BouncingScrollPhysics()`
- Scene atmosphere is **fixed** (does not scroll with text)
- Particle system is **fixed**
- The atmosphere subtly responds to scroll velocity: at high velocity, ambient motion slightly increases (parallax feel)

### Chapter Navigation

- Swipe left: advance to next chapter
- Swipe right: go to previous chapter
- Swiping reveals the chapter transition animation
- At end of chapter: a "Continue reading" prompt appears below the last paragraph (subtle pulsing upward arrow + chapter title of next)

### Progress Tracking

Progress is saved every 30 seconds during reading and on app pause/background. Saved as:
```dart
class ReadingProgress {
  final String bookId;
  final String chapterId;
  final double scrollOffset;       // 0.0 to 1.0
  final DateTime lastRead;
  final int totalWordsRead;
}
```

### Beat Handling

When the reader scrolls to a `BeatBlock`:

- `pause`: a subtle screen-wide pulse (scene accent color, 3% opacity, 800ms)
- `breathe`: the particle system slows for 3s, then resumes
- `heartbeat`: the vignette pulses in fast (100ms), twice, then fades out

### Redacted Reveal

`.redacted` spans are tap-interactive. Implement using `GestureDetector` wrapping a `Stack`:
- Layer 0: actual text, initially transparent
- Layer 1: filled `RoundedRectangle` in `scene.accentColor.withOpacity(0.85)` with slight sheen
- On tap: `AnimationController` runs slide-right + fade on Layer 1, while Layer 0 fades in

---

## 3.9 Design System

The Reader app UI (library, settings, nav bars) uses a purposefully minimal design system that steps back from the atmospheric immersion — it should feel like a frame, not compete with the book.

### Color Tokens

```dart
class LumeColors {
  // App UI (not scenes)
  static const uiBackground      = Color(0xFF0C0C0E);  // Near-black
  static const uiSurface         = Color(0xFF141416);  // Lifted surface
  static const uiSurfaceElevated = Color(0xFF1C1C1F);  // Cards
  static const uiBorder          = Color(0xFF2C2C30);  // Subtle borders
  static const uiText            = Color(0xFFF0EDE8);  // Primary text
  static const uiTextMuted       = Color(0xFF8A8890);  // Secondary text
  static const uiTextDisabled    = Color(0xFF4A4850);  // Disabled text
  static const uiAccent          = Color(0xFFD4AA70);  // Gold accent (app-level, not scene-level)
  static const uiDanger          = Color(0xFFE85050);
}
```

### Typography (App UI)

```dart
// App UI uses system sans-serif, not the book fonts
static const TextStyle heading1  = TextStyle(fontSize: 22, fontWeight: FontWeight.w500, color: LumeColors.uiText, letterSpacing: -0.3);
static const TextStyle heading2  = TextStyle(fontSize: 17, fontWeight: FontWeight.w500, color: LumeColors.uiText);
static const TextStyle body      = TextStyle(fontSize: 15, fontWeight: FontWeight.w400, color: LumeColors.uiText, height: 1.5);
static const TextStyle caption   = TextStyle(fontSize: 12, fontWeight: FontWeight.w400, color: LumeColors.uiTextMuted, letterSpacing: 0.2);
static const TextStyle label     = TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: LumeColors.uiTextMuted, letterSpacing: 0.5);
```

### Component Spec

**Book card:**
- `border-radius: 12dp`
- Background: `LumeColors.uiSurfaceElevated`
- Border: 0.5dp `LumeColors.uiBorder`
- Cover image: 64×96dp with `border-radius: 6dp`, clipped
- Progress bar: 2dp height, `LumeColors.uiAccent`, rounded ends
- Padding: 12dp all sides

**Buttons:**
- Primary: background `LumeColors.uiAccent`, text dark, `border-radius: 10dp`, height 48dp
- Secondary: background transparent, border 0.5dp `LumeColors.uiBorder`, text `LumeColors.uiText`
- Destructive: text `LumeColors.uiDanger`, no background

**Top/bottom reader bars:**
- Background: `Colors.black.withOpacity(0.65)` + `BackdropFilter(blur: 16)`
- Text: `LumeColors.uiText`
- Height: 56dp (top), 48dp (bottom)

---

## 3.10 Data Layer & State

### Drift Schema

```dart
class Books extends Table {
  TextColumn get id         => text()();
  TextColumn get filePath   => text()();
  TextColumn get title      => text()();
  TextColumn get author     => text()();
  TextColumn get coverPath  => text().nullable()();
  IntColumn  get wordCount  => integer().withDefault(const Constant(0))();
  DateTimeColumn get addedAt => dateTime()();
}

class ReadingProgressTable extends Table {
  TextColumn get bookId       => text()();
  TextColumn get chapterId    => text()();
  RealColumn get scrollOffset => real().withDefault(const Constant(0.0))();
  DateTimeColumn get lastRead  => dateTime()();
  IntColumn get wordsRead     => integer().withDefault(const Constant(0))();
}

class Bookmarks extends Table {
  TextColumn get id        => text()();
  TextColumn get bookId    => text()();
  TextColumn get chapterId => text()();
  RealColumn get offset    => real()();
  TextColumn get note      => text().nullable()();
  DateTimeColumn get createdAt => dateTime()();
}
```

### Riverpod Providers

```dart
// Reader state
final readerStateProvider = StateNotifierProvider.family<ReaderNotifier, ReaderState, String>(
  (ref, bookId) => ReaderNotifier(
    ref.read(loadChapterUsecaseProvider),
    ref.read(saveProgressUsecaseProvider),
    bookId,
  ),
);

// Scene/atmosphere state (drives all visual layers)
final sceneProvider = StateProvider.family<SceneConfig, String>(
  (ref, sceneId) => SceneRegistry.get(sceneId),
);

// Settings
final settingsProvider = StateNotifierProvider<SettingsNotifier, AppSettings>(
  (ref) => SettingsNotifier(ref.read(sharedPreferencesProvider)),
);

// Particle system — separate provider to avoid rebuilding prose on particle update
final particleControllerProvider = Provider.family<ParticleSystemController, SceneConfig>(
  (ref, scene) => ParticleSystemController(config: scene.particleConfig),
);
```

---

## 3.11 Performance Targets

| Metric | Target | Hard Limit |
|--------|--------|-----------|
| Chapter load time | < 300ms | 800ms |
| Initial render (first frame) | < 400ms | 1000ms |
| Particle frame time | < 4ms | 8ms |
| Scroll frame time | < 8ms | 16ms (60fps) |
| Transition animation | 60fps throughout | No jank |
| Memory (all layers active) | < 180MB | 250MB |
| Battery drain per hour reading | < 8% (mid-range Android) | 12% |
| APK size | < 25MB | 40MB |

### Performance Rules

1. **No rebuilds on particle update.** The particle `CustomPainter` must never trigger a `setState` on a parent widget. Use `RepaintBoundary` to isolate.
2. **Lazy chapter loading.** Never keep more than 2 chapters in memory. Load next chapter on background isolate when reader is 80% through current.
3. **Image caching.** Cover images are cached in memory with `imageCache.maximumSizeBytes = 50 * 1024 * 1024` (50MB cap).
4. **Audio preloading.** Preload next chapter's ambient audio 10 seconds before chapter end.
5. **Reduced motion.** When `MediaQuery.of(context).disableAnimations` is true: disable all particle systems, set all transition animations to simple `fade` (250ms max), disable ambient background motion.

---

## 3.12 Build & Distribution

### Android
- Target SDK: 35
- Min SDK: 26
- Build type: `flutter build apk --release --split-per-abi`
- Signing: Standard keystore, documented in `android/key.properties` (gitignored)
- Distribution: Google Play Store, category: Books & Reference

### iOS / macOS
- iOS deployment target: 15.0
- macOS deployment target: 12.0
- Signing: Apple Developer account, standard provisioning
- iOS: App Store, category: Books
- macOS: Mac App Store + direct DMG distribution

### Windows
- Build: `flutter build windows --release`
- Installer: Inno Setup script included in repo at `installers/windows/`
- Distribution: Microsoft Store + direct installer download

### Web
- Build: `flutter build web --release --web-renderer canvaskit`
- CanvasKit required for `CustomPainter` particle system at acceptable performance
- Host on: Vercel / Cloudflare Pages
- CORS: `.lume` files loaded via `dart:html` FileReader API (no server needed)

### Version Strategy
- Semantic versioning: `MAJOR.MINOR.PATCH`
- `1.x.x` — stable reader, stable format v1.0
- Format version bumps (e.g., new block types) increment MINOR
- Breaking format changes increment MAJOR (with migration guide)

---

*End of Lume PRD v1.0*

---

**Quick reference for AI coding tools:**
- Part I (§2) = the file format, authoring syntax, and compiler. Build this first.
- Part II (§3) = the Flutter reader app. Use Clean Architecture (same as Tether). Reference §3.3 for folder structure.
- The `SceneConfig` class (§3.5) must encode all values from §2.3 exactly.
- The `ParticleSystemController` (§3.6) implements all particle types from §2.5.
- The `FxController` (§3.6) implements all effects from §2.6.
- Always check §3.11 performance targets before adding any new visual effect.
