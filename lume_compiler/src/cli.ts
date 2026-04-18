#!/usr/bin/env node
/**
 * Lume Compiler CLI
 * Commands: compile, validate, inspect
 */

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
import { FrontMatterParser } from './compiler/frontmatter.js';
import { ASTParser } from './compiler/parser.js';
import { Validator } from './compiler/validator.js';
import { Bundler } from './compiler/bundler.js';
import { Manifest, Chapter } from './schema/index.js';

const program = new Command();

program
  .name('lumec')
  .description('Lume Compiler - Compile LumeDown (.lmd) into immersive .lume books')
  .version('1.0.0');

// Compile command
program
  .command('compile')
  .description('Compile a .lmd file into a .lume bundle')
  .argument('<input>', 'Input .lmd file path')
  .option('-o, --output <path>', 'Output .lume file path', 'book.lume')
  .option('-a, --assets <path>', 'Path to assets folder')
  .option('-v, --verbose', 'Show detailed output', false)
  .option('--no-validate', 'Skip validation step')
  .action(async (input: string, options) => {
    try {
      const startTime = Date.now();
      
      console.log(chalk.blue('🔥 Lume Compiler v1.0.0'));
      console.log(chalk.gray(`Compiling: ${input}`));

      // Check input file exists
      if (!fs.existsSync(input)) {
        console.error(chalk.red(`Error: Input file not found: ${input}`));
        process.exit(1);
      }

      // Read input
      const content = fs.readFileSync(input, 'utf8');
      const basePath = path.dirname(path.resolve(input));

      // Parse front matter
      const frontMatterParser = new FrontMatterParser();
      const { frontMatter, remainingContent } = frontMatterParser.parse(content);

      if (options.verbose) {
        console.log(chalk.gray(`  ✓ Parsed front matter: "${frontMatter.metadata.title}" by ${frontMatter.metadata.author}`));
      }

      // Parse AST
      const astParser = new ASTParser();
      const ast = astParser.parse(remainingContent);

      if (options.verbose) {
        console.log(chalk.gray(`  ✓ Parsed ${ast.chapters.length} chapter(s)`));
      }

      // Convert to Chapter JSON
      const chapters: Chapter[] = ast.chapters.map(ch => astParser.toChapterJSON(ch));

      // Validation
      if (options.validate !== false) {
        const validator = new Validator(basePath);
        const assetsPath = options.assets ? path.resolve(options.assets) : basePath;
        
        // Create temporary manifest for validation
        const tempManifest: Manifest = {
          lume_version: '1.0',
          format: 'lume',
          metadata: frontMatter.metadata,
          cover: frontMatter.cover || 'cover.webp',
          chapters: chapters.map((ch, idx) => ({
            id: ch.id,
            title: ch.title,
            order: idx + 1,
            file: `content/chapter_${String(idx + 1).padStart(2, '0')}.json`,
            scene: ch.scene,
            mood: ch.mood,
            word_count: 0,
          })),
          custom_scenes: frontMatter.customScenes,
          settings: {
            default_font_size: 100,
            default_ambient_volume: 0.3,
            allow_particle_disable: true,
            allow_animation_disable: true,
          },
        };

        const validationResult = validator.validateBook(tempManifest, chapters, assetsPath);

        if (!validationResult.valid) {
          console.error(chalk.red('\nValidation failed:'));
          for (const error of validationResult.errors) {
            console.error(chalk.red(`  ✗ [${error.code}] ${error.message}`));
            if (error.context) {
              console.error(chalk.red(`    Context: ${error.context}`));
            }
          }
          process.exit(1);
        }

        if (validationResult.warnings.length > 0) {
          console.log(chalk.yellow('\nWarnings:'));
          for (const warning of validationResult.warnings) {
            console.log(chalk.yellow(`  ⚠ [${warning.code}] ${warning.message}`));
          }
        }

        if (options.verbose) {
          console.log(chalk.gray('  ✓ Validation passed'));
        }
      }

      // Bundle
      const bundler = new Bundler({
        outputPath: options.output,
        sourcePath: basePath,
        assetsPath: options.assets ? path.resolve(options.assets) : basePath,
      });

      const coverPath = frontMatter.cover 
        ? path.resolve(basePath, frontMatter.cover)
        : undefined;

      const result = await bundler.bundle(frontMatter, chapters, coverPath);

      if (!result.success) {
        console.error(chalk.red('\nBundle creation failed:'));
        for (const error of result.errors) {
          console.error(chalk.red(`  ✗ ${error}`));
        }
        process.exit(1);
      }

      const duration = Date.now() - startTime;

      console.log(chalk.green('\n✓ Compilation successful!'));
      console.log(chalk.gray(`  Output: ${result.outputPath}`));
      console.log(chalk.gray(`  Size: ${formatBytes(result.sizeBytes || 0)}`));
      console.log(chalk.gray(`  Chapters: ${result.chaptersCompiled}`));
      console.log(chalk.gray(`  Duration: ${duration}ms`));

      if (result.warnings && result.warnings.length > 0) {
        console.log(chalk.yellow(`\n  ${result.warnings.length} warning(s)`));
      }

    } catch (error) {
      console.error(chalk.red(`\nError: ${(error as Error).message}`));
      if (options.verbose) {
        console.error((error as Error).stack);
      }
      process.exit(1);
    }
  });

// Validate command
program
  .command('validate')
  .description('Validate a .lmd file or .lume bundle without compiling')
  .argument('<input>', 'Input .lmd or .lume file path')
  .option('-a, --assets <path>', 'Path to assets folder')
  .option('-v, --verbose', 'Show detailed output', false)
  .action(async (input: string, options) => {
    try {
      console.log(chalk.blue('🔍 Lume Validator'));
      
      if (!fs.existsSync(input)) {
        console.error(chalk.red(`Error: Input file not found: ${input}`));
        process.exit(1);
      }

      const ext = path.extname(input).toLowerCase();

      if (ext === '.lume') {
        // Validate existing bundle
        const result = Bundler.inspect(input);
        
        if (result.errors.length > 0) {
          console.error(chalk.red('\nBundle inspection failed:'));
          for (const error of result.errors) {
            console.error(chalk.red(`  ✗ ${error}`));
          }
          process.exit(1);
        }

        console.log(chalk.green('\n✓ Bundle is valid'));
        
        if (result.manifest) {
          console.log(chalk.gray(`\n  Title: ${result.manifest.metadata.title}`));
          console.log(chalk.gray(`  Author: ${result.manifest.metadata.author}`));
          console.log(chalk.gray(`  Chapters: ${result.manifest.chapters.length}`));
          console.log(chalk.gray(`  Custom Scenes: ${result.manifest.custom_scenes.length}`));
        }

        if (options.verbose) {
          console.log(chalk.gray('\n  Contents:'));
          for (const entry of result.entries) {
            console.log(chalk.gray(`    ${entry}`));
          }
        }

      } else {
        // Validate .lmd source
        const content = fs.readFileSync(input, 'utf8');
        const basePath = path.dirname(path.resolve(input));

        const frontMatterParser = new FrontMatterParser();
        const { frontMatter, remainingContent } = frontMatterParser.parse(content);

        const astParser = new ASTParser();
        const ast = astParser.parse(remainingContent);
        const chapters = ast.chapters.map(ch => astParser.toChapterJSON(ch));

        const validator = new Validator(basePath);
        const assetsPath = options.assets ? path.resolve(options.assets) : basePath;

        const tempManifest: Manifest = {
          lume_version: '1.0',
          format: 'lume',
          metadata: frontMatter.metadata,
          cover: frontMatter.cover || 'cover.webp',
          chapters: chapters.map((ch, idx) => ({
            id: ch.id,
            title: ch.title,
            order: idx + 1,
            file: `content/chapter_${String(idx + 1).padStart(2, '0')}.json`,
            scene: ch.scene,
            mood: ch.mood,
            word_count: 0,
          })),
          custom_scenes: frontMatter.customScenes,
          settings: {
            default_font_size: 100,
            default_ambient_volume: 0.3,
            allow_particle_disable: true,
            allow_animation_disable: true,
          },
        };

        const result = validator.validateBook(tempManifest, chapters, assetsPath);

        if (!result.valid) {
          console.error(chalk.red('\nValidation failed:'));
          for (const error of result.errors) {
            console.error(chalk.red(`  ✗ [${error.code}] ${error.message}`));
            if (error.context) {
              console.error(chalk.red(`    Context: ${error.context}`));
            }
          }
          process.exit(1);
        }

        console.log(chalk.green('\n✓ Validation passed'));
        
        if (result.warnings.length > 0) {
          console.log(chalk.yellow(`\nWarnings (${result.warnings.length}):`));
          for (const warning of result.warnings) {
            console.log(chalk.yellow(`  ⚠ [${warning.code}] ${warning.message}`));
          }
        }

        if (options.verbose) {
          console.log(chalk.gray(`\n  Book: "${frontMatter.metadata.title}"`));
          console.log(chalk.gray(`  Chapters: ${chapters.length}`));
          console.log(chalk.gray(`  Custom Scenes: ${frontMatter.customScenes.length}`));
        }
      }

    } catch (error) {
      console.error(chalk.red(`\nError: ${(error as Error).message}`));
      process.exit(1);
    }
  });

// Inspect command
program
  .command('inspect')
  .description('Inspect the contents of a .lume bundle')
  .argument('<bundle>', 'Path to .lume bundle')
  .action((bundle: string) => {
    try {
      console.log(chalk.blue('📦 Lume Bundle Inspector'));

      if (!fs.existsSync(bundle)) {
        console.error(chalk.red(`Error: Bundle not found: ${bundle}`));
        process.exit(1);
      }

      const result = Bundler.inspect(bundle);

      if (result.errors.length > 0 && !result.manifest) {
        console.error(chalk.red('\nFailed to inspect bundle:'));
        for (const error of result.errors) {
          console.error(chalk.red(`  ✗ ${error}`));
        }
        process.exit(1);
      }

      console.log(chalk.green('\nBundle structure:'));
      
      // Group by directory
      const grouped: Record<string, string[]> = {};
      for (const entry of result.entries) {
        const dir = path.dirname(entry);
        if (!grouped[dir]) grouped[dir] = [];
        grouped[dir].push(path.basename(entry));
      }

      for (const [dir, files] of Object.entries(grouped)) {
        console.log(chalk.gray(`\n${dir === '.' ? 'Root' : dir}/`));
        for (const file of files) {
          console.log(chalk.gray(`  ${file}`));
        }
      }

      if (result.manifest) {
        console.log(chalk.blue('\nManifest:'));
        console.log(chalk.gray(`  Title: ${result.manifest.metadata.title}`));
        console.log(chalk.gray(`  Author: ${result.manifest.metadata.author}`));
        console.log(chalk.gray(`  Lume Version: ${result.manifest.lume_version}`));
        console.log(chalk.gray(`  Chapters: ${result.manifest.chapters.length}`));
        
        if (result.manifest.metadata.reading_time_minutes) {
          console.log(chalk.gray(`  Est. Reading Time: ${result.manifest.metadata.reading_time_minutes} min`));
        }

        console.log(chalk.blue('\nChapter List:'));
        for (const ch of result.manifest.chapters) {
          console.log(chalk.gray(`  ${ch.order}. ${ch.title} [${ch.scene}:${ch.mood}]`));
        }
      }

    } catch (error) {
      console.error(chalk.red(`\nError: ${(error as Error).message}`));
      process.exit(1);
    }
  });

// Helper function
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

program.parse();
