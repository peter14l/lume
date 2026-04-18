/**
 * Lume Compiler Test Suite
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

import { FrontMatterParser } from '../src/compiler/frontmatter.js';
import { Tokenizer, TokenType } from '../src/compiler/tokenizer.js';
import { ASTParser } from '../src/compiler/parser.js';
import { Validator } from '../src/compiler/validator.js';
import { Bundler } from '../src/compiler/bundler.js';
import { compile } from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Sample LumeDown content for testing
const sampleContent = `---
title: "Test Book"
author: "Test Author"
language: en
version: 1.0
---chapter---

@chapter
id: ch_01
title: "Test Chapter"
scene: forest
mood: contemplative
transition_in: fade
transition_out: dissolve

# Test Chapter

This is a [test]{.glow} paragraph with *emphasis* and **strong** text.

@beat pause 500ms

@fx rumble intensity:light duration:2s

@divider ripple
`;

describe('FrontMatterParser', () => {
  const parser = new FrontMatterParser();

  it('should parse valid front matter', () => {
    const { frontMatter, remainingContent } = parser.parse(sampleContent);
    
    assert.strictEqual(frontMatter.metadata.title, 'Test Book');
    assert.strictEqual(frontMatter.metadata.author, 'Test Author');
    assert.strictEqual(frontMatter.metadata.language, 'en');
    assert.ok(frontMatter.metadata.id, 'Should generate UUID');
    assert.ok(remainingContent.includes('@chapter'), 'Should have remaining content');
  });

  it('should throw on missing front matter', () => {
    assert.throws(() => {
      parser.parse('No front matter here');
    }, /No front matter found/);
  });

  it('should throw on missing required fields', () => {
    assert.throws(() => {
      parser.parse('---\nauthor: Test\n---\ntest');
    }, /must include "title"/);
  });
});

describe('Tokenizer', () => {
  const tokenizer = new Tokenizer();

  it('should tokenize chapter directive', () => {
    const tokens = tokenizer.tokenize('@chapter\nid: ch_01\ntitle: "Test"\nscene: forest\nmood: contemplative');
    
    const chapterToken = tokens.find(t => t.type === TokenType.DIRECTIVE_CHAPTER);
    assert.ok(chapterToken, 'Should have chapter directive token');
    assert.ok(chapterToken?.metadata?.parsed, 'Should have parsed metadata');
  });

  it('should tokenize inline styles', () => {
    const tokens = tokenizer.tokenize('[text]{.glow}');
    
    const styleToken = tokens.find(t => t.type === TokenType.INLINE_STYLE);
    assert.ok(styleToken, 'Should have inline style token');
    assert.deepStrictEqual(styleToken?.metadata?.classes, ['glow']);
    assert.strictEqual(styleToken?.metadata?.content, 'text');
  });

  it('should tokenize emphasis', () => {
    const tokens = tokenizer.tokenize('*emphasized* and _also emphasized_');
    
    const emphasisTokens = tokens.filter(t => t.type === TokenType.EMPHASIS);
    assert.strictEqual(emphasisTokens.length, 2);
  });

  it('should tokenize beat directive', () => {
    const tokens = tokenizer.tokenize('@beat pause 800ms');
    
    const beatToken = tokens.find(t => t.type === TokenType.DIRECTIVE_BEAT);
    assert.ok(beatToken);
    assert.strictEqual(beatToken?.metadata?.parsed.style, 'pause');
    assert.strictEqual(beatToken?.metadata?.parsed.duration_ms, 800);
  });

  it('should tokenize FX directive with params', () => {
    const tokens = tokenizer.tokenize('@fx rumble intensity:light duration:2s');
    
    const fxToken = tokens.find(t => t.type === TokenType.DIRECTIVE_FX);
    assert.ok(fxToken);
    assert.strictEqual(fxToken?.metadata?.parsed.effect, 'rumble');
    assert.strictEqual(fxToken?.metadata?.parsed.params.intensity, 'light');
    assert.strictEqual(fxToken?.metadata?.parsed.params.duration, 2000);
  });

  it('should tokenize headings', () => {
    const tokens = tokenizer.tokenize('# Heading 1\n## Heading 2');
    
    const headings = tokens.filter(t => t.type === TokenType.HEADING);
    assert.strictEqual(headings.length, 2);
    assert.strictEqual(headings[0].metadata?.level, 1);
    assert.strictEqual(headings[1].metadata?.level, 2);
  });
});

describe('ASTParser', () => {
  const parser = new ASTParser();

  it('should parse chapter structure', () => {
    const ast = parser.parse(sampleContent.replace(/---[\s\S]*?---/, ''));
    
    assert.strictEqual(ast.chapters.length, 1);
    assert.strictEqual(ast.chapters[0].id, 'ch_01');
    assert.strictEqual(ast.chapters[0].title, 'Test Chapter');
    assert.strictEqual(ast.chapters[0].scene, 'forest');
  });

  it('should parse paragraph blocks with spans', () => {
    const ast = parser.parse(sampleContent.replace(/---[\s\S]*?---/, ''));
    const chapter = ast.chapters[0];
    
    const paragraphBlocks = chapter.blocks.filter(b => b.type === 'paragraph');
    assert.ok(paragraphBlocks.length > 0, 'Should have paragraph blocks');
    
    // Check first paragraph has styled span
    const firstPara = paragraphBlocks[0] as {spans: Array<{type: string}>};
    const styledSpan = firstPara.spans.find(s => s.type === 'styled');
    assert.ok(styledSpan, 'Should have styled span');
  });

  it('should parse beat blocks', () => {
    const ast = parser.parse(sampleContent.replace(/---[\s\S]*?---/, ''));
    const chapter = ast.chapters[0];
    
    const beatBlocks = chapter.blocks.filter(b => b.type === 'beat');
    assert.strictEqual(beatBlocks.length, 1);
    assert.strictEqual((beatBlocks[0] as {style: string}).style, 'pause');
    assert.strictEqual((beatBlocks[0] as {duration_ms: number}).duration_ms, 500);
  });

  it('should parse FX blocks', () => {
    const ast = parser.parse(sampleContent.replace(/---[\s\S]*?---/, ''));
    const chapter = ast.chapters[0];
    
    const fxBlocks = chapter.blocks.filter(b => b.type === 'fx');
    assert.strictEqual(fxBlocks.length, 1);
    assert.strictEqual((fxBlocks[0] as {effect: string}).effect, 'rumble');
  });

  it('should convert to Chapter JSON', () => {
    const ast = parser.parse(sampleContent.replace(/---[\s\S]*?---/, ''));
    const chapterJSON = parser.toChapterJSON(ast.chapters[0]);
    
    assert.strictEqual(chapterJSON.id, 'ch_01');
    assert.strictEqual(chapterJSON.type, undefined); // Chapter doesn't have type field
    assert.ok(Array.isArray(chapterJSON.blocks));
    assert.strictEqual(chapterJSON.transition_in, 'fade');
    assert.strictEqual(chapterJSON.ambient_volume, 0.3);
  });
});

describe('Validator', () => {
  const validator = new Validator(process.cwd());

  it('should validate valid chapter', () => {
    const chapter = {
      id: 'ch_01',
      title: 'Test',
      scene: 'forest',
      mood: 'contemplative',
      transition_in: 'fade',
      transition_out: 'dissolve',
      ambient_audio: null,
      ambient_volume: 0.3,
      blocks: [
        { type: 'heading', level: 1, text: 'Test', reveal: 'default' },
        { type: 'paragraph', spans: [{ type: 'text', content: 'Hello' }], reveal: 'default' },
      ],
    };

    const result = validator.validateChapter(chapter);
    assert.strictEqual(result.valid, true);
    assert.strictEqual(result.errors.length, 0);
  });

  it('should reject invalid scene', () => {
    const chapter = {
      id: 'ch_01',
      title: 'Test',
      scene: 'invalid_scene',
      mood: 'contemplative',
      transition_in: 'fade',
      transition_out: 'dissolve',
      ambient_audio: null,
      ambient_volume: 0.3,
      blocks: [],
    };

    const result = validator.validateChapter(chapter);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some(e => e.code === 'CHAPTER_INVALID_SCENE'));
  });

  it('should warn on unknown FX effect', () => {
    const chapter = {
      id: 'ch_01',
      title: 'Test',
      scene: 'forest',
      mood: 'contemplative',
      transition_in: 'fade',
      transition_out: 'dissolve',
      ambient_audio: null,
      ambient_volume: 0.3,
      blocks: [
        { type: 'fx', effect: 'unknown_effect', params: {} },
      ],
    };

    const result = validator.validateChapter(chapter);
    assert.ok(result.warnings.some(w => w.code === 'BLOCK_UNKNOWN_FX'));
  });

  it('should validate custom scenes', () => {
    const manifest = {
      lume_version: '1.0',
      format: 'lume' as const,
      metadata: {
        id: 'test',
        title: 'Test',
        author: 'Test',
        language: 'en',
      },
      cover: 'cover.webp',
      chapters: [],
      custom_scenes: [
        {
          id: 'cathedral',
          label: 'Cathedral',
          bg_gradient: {
            type: 'radial',
            origin: ['50%', '80%'],
            stops: [{ color: '#000', position: '0%' }],
          },
          particle: {
            type: 'dust',
            color: '#fff',
          },
          accent_color: '#fff',
          glow_color: 'rgba(255,255,255,0.5)',
          text_color: '#fff',
          muted_text_color: 'rgba(255,255,255,0.7)',
          ambient_motion: { type: 'sine' },
          vignette_color: 'rgba(0,0,0,0.5)',
        },
      ],
      settings: {
        default_font_size: 100,
        default_ambient_volume: 0.3,
        allow_particle_disable: true,
        allow_animation_disable: true,
      },
    };

    const chapter = {
      id: 'ch_01',
      title: 'Test',
      scene: 'cathedral', // Custom scene
      mood: 'default',
      transition_in: 'fade',
      transition_out: 'dissolve',
      ambient_audio: null,
      ambient_volume: 0.3,
      blocks: [],
    };

    const result = validator.validateBook(manifest, [chapter]);
    assert.strictEqual(result.valid, true);
    assert.strictEqual(result.errors.length, 0);
  });
});

describe('Integration: compile()', () => {
  const testOutputPath = path.join(__dirname, 'output_test.lume');

  after(() => {
    // Cleanup
    if (fs.existsSync(testOutputPath)) {
      fs.unlinkSync(testOutputPath);
    }
  });

  it('should compile a valid LumeDown file', async () => {
    const result = await compile(sampleContent, {
      sourcePath: __dirname,
      outputPath: testOutputPath,
      validate: true,
    });

    assert.strictEqual(result.success, true, `Errors: ${result.errors.join(', ')}`);
    assert.ok(result.chapters);
    assert.strictEqual(result.chapters!.length, 1);
    assert.ok(fs.existsSync(testOutputPath));
  });
});

describe('Bundler.inspect()', () => {
  it('should inspect a valid bundle', () => {
    // Create a test bundle first
    const testBundlePath = path.join(__dirname, 'inspect_test.lume');
    
    // Create minimal test bundle
    const AdmZip = require('adm-zip');
    const zip = new AdmZip();
    
    const manifest = {
      lume_version: '1.0',
      format: 'lume',
      metadata: {
        id: 'test',
        title: 'Test Book',
        author: 'Test Author',
        language: 'en',
      },
      cover: 'cover.webp',
      chapters: [],
      custom_scenes: [],
      settings: {
        default_font_size: 100,
        default_ambient_volume: 0.3,
        allow_particle_disable: true,
        allow_animation_disable: true,
      },
    };
    
    zip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest)));
    zip.writeZip(testBundlePath);
    
    // Now inspect it
    const result = Bundler.inspect(testBundlePath);
    
    assert.strictEqual(result.errors.length, 0);
    assert.ok(result.entries.includes('manifest.json'));
    assert.ok(result.manifest);
    assert.strictEqual(result.manifest.metadata.title, 'Test Book');
    
    // Cleanup
    fs.unlinkSync(testBundlePath);
  });

  it('should error on non-existent bundle', () => {
    const result = Bundler.inspect('/nonexistent/path.lume');
    assert.ok(result.errors.length > 0);
  });
});
