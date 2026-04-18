"use strict";
/**
 * Lume Compiler - Main entry point
 *
 * Provides programmatic access to the Lume compiler functionality.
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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.compile = compile;
__exportStar(require("./schema/index.js"), exports);
__exportStar(require("./compiler/index.js"), exports);
// Main compile function for programmatic use
const frontmatter_js_1 = require("./compiler/frontmatter.js");
const parser_js_1 = require("./compiler/parser.js");
const validator_js_1 = require("./compiler/validator.js");
const bundler_js_1 = require("./compiler/bundler.js");
/**
 * Compile a LumeDown file programmatically
 */
async function compile(content, options) {
    const errors = [];
    try {
        // Parse front matter
        const frontMatterParser = new frontmatter_js_1.FrontMatterParser();
        const { frontMatter, remainingContent } = frontMatterParser.parse(content);
        // Parse AST
        const astParser = new parser_js_1.ASTParser();
        const ast = astParser.parse(remainingContent);
        // Convert to chapters
        const chapters = ast.chapters.map(ch => astParser.toChapterJSON(ch));
        // Validate if requested
        if (options.validate !== false) {
            const validator = new validator_js_1.Validator(options.sourcePath);
            const assetsPath = options.assetsPath || options.sourcePath;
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
                for (const error of validationResult.errors) {
                    errors.push(`[${error.code}] ${error.message}`);
                }
                return { success: false, errors };
            }
        }
        // Bundle
        const bundler = new bundler_js_1.Bundler({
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
    }
    catch (error) {
        return {
            success: false,
            errors: [...errors, error.message],
        };
    }
}
//# sourceMappingURL=index.js.map