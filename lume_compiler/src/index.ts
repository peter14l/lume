/**
 * Lume Compiler - Main entry point
 * 
 * Provides programmatic access to the Lume compiler functionality.
 */

export * from './schema/index.js';
export * from './compiler/index.js';

// Main compile function for programmatic use
import { FrontMatterParser } from './compiler/frontmatter.js';
import { ASTParser } from './compiler/parser.js';
import { Validator } from './compiler/validator.js';
import { Bundler, BundleResult } from './compiler/bundler.js';
import { Manifest, Chapter } from './schema/index.js';

export interface CompileOptions {
  sourcePath: string;
  outputPath: string;
  assetsPath?: string;
  validate?: boolean;
}

export interface CompileResult {
  success: boolean;
  result?: BundleResult;
  chapters?: Chapter[];
  manifest?: Manifest;
  errors: string[];
}

/**
 * Compile a LumeDown file programmatically
 */
export async function compile(
  content: string,
  options: CompileOptions
): Promise<CompileResult> {
  const errors: string[] = [];

  try {
    // Parse front matter
    const frontMatterParser = new FrontMatterParser();
    const { frontMatter, remainingContent } = frontMatterParser.parse(content);

    // Parse AST
    const astParser = new ASTParser();
    const ast = astParser.parse(remainingContent);

    // Convert to chapters
    const chapters: Chapter[] = ast.chapters.map(ch => astParser.toChapterJSON(ch));

    // Validate if requested
    if (options.validate !== false) {
      const validator = new Validator(options.sourcePath);
      const assetsPath = options.assetsPath || options.sourcePath;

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
        for (const error of validationResult.errors) {
          errors.push(`[${error.code}] ${error.message}`);
        }
        return { success: false, errors };
      }
    }

    // Bundle
    const bundler = new Bundler({
      outputPath: options.outputPath,
      sourcePath: options.sourcePath,
      assetsPath: options.assetsPath,
    });

    const result = await bundler.bundle(frontMatter, chapters, frontMatter.cover);

    return {
      success: result.success,
      result,
      chapters,
      errors: [...errors, ...result.errors],
    };

  } catch (error) {
    return {
      success: false,
      errors: [...errors, (error as Error).message],
    };
  }
}
