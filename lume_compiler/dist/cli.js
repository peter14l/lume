#!/usr/bin/env node
"use strict";
/**
 * Lume Compiler CLI
 * Commands: compile, validate, inspect
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const frontmatter_js_1 = require("./compiler/frontmatter.js");
const parser_js_1 = require("./compiler/parser.js");
const validator_js_1 = require("./compiler/validator.js");
const bundler_js_1 = require("./compiler/bundler.js");
const program = new commander_1.Command();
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
    .action(async (input, options) => {
    try {
        const startTime = Date.now();
        console.log(chalk_1.default.blue('🔥 Lume Compiler v1.0.0'));
        console.log(chalk_1.default.gray(`Compiling: ${input}`));
        // Check input file exists
        if (!fs.existsSync(input)) {
            console.error(chalk_1.default.red(`Error: Input file not found: ${input}`));
            process.exit(1);
        }
        // Read input
        const content = fs.readFileSync(input, 'utf8');
        const basePath = path.dirname(path.resolve(input));
        // Parse front matter
        const frontMatterParser = new frontmatter_js_1.FrontMatterParser();
        const { frontMatter, remainingContent } = frontMatterParser.parse(content);
        if (options.verbose) {
            console.log(chalk_1.default.gray(`  ✓ Parsed front matter: "${frontMatter.metadata.title}" by ${frontMatter.metadata.author}`));
        }
        // Parse AST
        const astParser = new parser_js_1.ASTParser();
        const ast = astParser.parse(remainingContent);
        if (options.verbose) {
            console.log(chalk_1.default.gray(`  ✓ Parsed ${ast.chapters.length} chapter(s)`));
        }
        // Convert to Chapter JSON
        const chapters = ast.chapters.map(ch => astParser.toChapterJSON(ch));
        // Validation
        if (options.validate !== false) {
            const validator = new validator_js_1.Validator(basePath);
            const assetsPath = options.assets ? path.resolve(options.assets) : basePath;
            // Create temporary manifest for validation
            const tempManifest = {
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
                console.error(chalk_1.default.red('\nValidation failed:'));
                for (const error of validationResult.errors) {
                    console.error(chalk_1.default.red(`  ✗ [${error.code}] ${error.message}`));
                    if (error.context) {
                        console.error(chalk_1.default.red(`    Context: ${error.context}`));
                    }
                }
                process.exit(1);
            }
            if (validationResult.warnings.length > 0) {
                console.log(chalk_1.default.yellow('\nWarnings:'));
                for (const warning of validationResult.warnings) {
                    console.log(chalk_1.default.yellow(`  ⚠ [${warning.code}] ${warning.message}`));
                }
            }
            if (options.verbose) {
                console.log(chalk_1.default.gray('  ✓ Validation passed'));
            }
        }
        // Bundle
        const bundler = new bundler_js_1.Bundler({
            outputPath: options.output,
            sourcePath: basePath,
            assetsPath: options.assets ? path.resolve(options.assets) : basePath,
        });
        const coverPath = frontMatter.cover
            ? path.resolve(basePath, frontMatter.cover)
            : undefined;
        const result = await bundler.bundle(frontMatter, chapters, coverPath);
        if (!result.success) {
            console.error(chalk_1.default.red('\nBundle creation failed:'));
            for (const error of result.errors) {
                console.error(chalk_1.default.red(`  ✗ ${error}`));
            }
            process.exit(1);
        }
        const duration = Date.now() - startTime;
        console.log(chalk_1.default.green('\n✓ Compilation successful!'));
        console.log(chalk_1.default.gray(`  Output: ${result.outputPath}`));
        console.log(chalk_1.default.gray(`  Size: ${formatBytes(result.sizeBytes || 0)}`));
        console.log(chalk_1.default.gray(`  Chapters: ${result.chaptersCompiled}`));
        console.log(chalk_1.default.gray(`  Duration: ${duration}ms`));
        if (result.warnings && result.warnings.length > 0) {
            console.log(chalk_1.default.yellow(`\n  ${result.warnings.length} warning(s)`));
        }
    }
    catch (error) {
        console.error(chalk_1.default.red(`\nError: ${error.message}`));
        if (options.verbose) {
            console.error(error.stack);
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
    .action(async (input, options) => {
    try {
        console.log(chalk_1.default.blue('🔍 Lume Validator'));
        if (!fs.existsSync(input)) {
            console.error(chalk_1.default.red(`Error: Input file not found: ${input}`));
            process.exit(1);
        }
        const ext = path.extname(input).toLowerCase();
        if (ext === '.lume') {
            // Validate existing bundle
            const result = bundler_js_1.Bundler.inspect(input);
            if (result.errors.length > 0) {
                console.error(chalk_1.default.red('\nBundle inspection failed:'));
                for (const error of result.errors) {
                    console.error(chalk_1.default.red(`  ✗ ${error}`));
                }
                process.exit(1);
            }
            console.log(chalk_1.default.green('\n✓ Bundle is valid'));
            if (result.manifest) {
                console.log(chalk_1.default.gray(`\n  Title: ${result.manifest.metadata.title}`));
                console.log(chalk_1.default.gray(`  Author: ${result.manifest.metadata.author}`));
                console.log(chalk_1.default.gray(`  Chapters: ${result.manifest.chapters.length}`));
                console.log(chalk_1.default.gray(`  Custom Scenes: ${result.manifest.custom_scenes.length}`));
            }
            if (options.verbose) {
                console.log(chalk_1.default.gray('\n  Contents:'));
                for (const entry of result.entries) {
                    console.log(chalk_1.default.gray(`    ${entry}`));
                }
            }
        }
        else {
            // Validate .lmd source
            const content = fs.readFileSync(input, 'utf8');
            const basePath = path.dirname(path.resolve(input));
            const frontMatterParser = new frontmatter_js_1.FrontMatterParser();
            const { frontMatter, remainingContent } = frontMatterParser.parse(content);
            const astParser = new parser_js_1.ASTParser();
            const ast = astParser.parse(remainingContent);
            const chapters = ast.chapters.map(ch => astParser.toChapterJSON(ch));
            const validator = new validator_js_1.Validator(basePath);
            const assetsPath = options.assets ? path.resolve(options.assets) : basePath;
            const tempManifest = {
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
                console.error(chalk_1.default.red('\nValidation failed:'));
                for (const error of result.errors) {
                    console.error(chalk_1.default.red(`  ✗ [${error.code}] ${error.message}`));
                    if (error.context) {
                        console.error(chalk_1.default.red(`    Context: ${error.context}`));
                    }
                }
                process.exit(1);
            }
            console.log(chalk_1.default.green('\n✓ Validation passed'));
            if (result.warnings.length > 0) {
                console.log(chalk_1.default.yellow(`\nWarnings (${result.warnings.length}):`));
                for (const warning of result.warnings) {
                    console.log(chalk_1.default.yellow(`  ⚠ [${warning.code}] ${warning.message}`));
                }
            }
            if (options.verbose) {
                console.log(chalk_1.default.gray(`\n  Book: "${frontMatter.metadata.title}"`));
                console.log(chalk_1.default.gray(`  Chapters: ${chapters.length}`));
                console.log(chalk_1.default.gray(`  Custom Scenes: ${frontMatter.customScenes.length}`));
            }
        }
    }
    catch (error) {
        console.error(chalk_1.default.red(`\nError: ${error.message}`));
        process.exit(1);
    }
});
// Inspect command
program
    .command('inspect')
    .description('Inspect the contents of a .lume bundle')
    .argument('<bundle>', 'Path to .lume bundle')
    .action((bundle) => {
    try {
        console.log(chalk_1.default.blue('📦 Lume Bundle Inspector'));
        if (!fs.existsSync(bundle)) {
            console.error(chalk_1.default.red(`Error: Bundle not found: ${bundle}`));
            process.exit(1);
        }
        const result = bundler_js_1.Bundler.inspect(bundle);
        if (result.errors.length > 0 && !result.manifest) {
            console.error(chalk_1.default.red('\nFailed to inspect bundle:'));
            for (const error of result.errors) {
                console.error(chalk_1.default.red(`  ✗ ${error}`));
            }
            process.exit(1);
        }
        console.log(chalk_1.default.green('\nBundle structure:'));
        // Group by directory
        const grouped = {};
        for (const entry of result.entries) {
            const dir = path.dirname(entry);
            if (!grouped[dir])
                grouped[dir] = [];
            grouped[dir].push(path.basename(entry));
        }
        for (const [dir, files] of Object.entries(grouped)) {
            console.log(chalk_1.default.gray(`\n${dir === '.' ? 'Root' : dir}/`));
            for (const file of files) {
                console.log(chalk_1.default.gray(`  ${file}`));
            }
        }
        if (result.manifest) {
            console.log(chalk_1.default.blue('\nManifest:'));
            console.log(chalk_1.default.gray(`  Title: ${result.manifest.metadata.title}`));
            console.log(chalk_1.default.gray(`  Author: ${result.manifest.metadata.author}`));
            console.log(chalk_1.default.gray(`  Lume Version: ${result.manifest.lume_version}`));
            console.log(chalk_1.default.gray(`  Chapters: ${result.manifest.chapters.length}`));
            if (result.manifest.metadata.reading_time_minutes) {
                console.log(chalk_1.default.gray(`  Est. Reading Time: ${result.manifest.metadata.reading_time_minutes} min`));
            }
            console.log(chalk_1.default.blue('\nChapter List:'));
            for (const ch of result.manifest.chapters) {
                console.log(chalk_1.default.gray(`  ${ch.order}. ${ch.title} [${ch.scene}:${ch.mood}]`));
            }
        }
    }
    catch (error) {
        console.error(chalk_1.default.red(`\nError: ${error.message}`));
        process.exit(1);
    }
});
// Helper function
function formatBytes(bytes) {
    if (bytes === 0)
        return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
program.parse();
//# sourceMappingURL=cli.js.map