"use strict";
/**
 * Bundler
 * Serializes AST to JSON and bundles into a ZIP archive (.lume)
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
exports.Bundler = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const adm_zip_1 = __importDefault(require("adm-zip"));
class Bundler {
    options;
    errors = [];
    warnings = [];
    constructor(options) {
        this.options = {
            compressionLevel: 6, // DEFLATE default
            ...options,
        };
    }
    /**
     * Create a .lume bundle from compiled chapters
     */
    async bundle(frontMatter, chapters, coverPath) {
        this.errors = [];
        this.warnings = [];
        try {
            const zip = new adm_zip_1.default();
            // Determine assets base path
            const assetsBasePath = this.options.assetsPath || this.options.sourcePath;
            // Build manifest
            const manifest = this.buildManifest(frontMatter, chapters, coverPath);
            // Validate and add cover image
            const resolvedCoverPath = await this.addCoverImage(zip, manifest, assetsBasePath);
            if (resolvedCoverPath) {
                manifest.cover = 'cover.webp';
            }
            // Add manifest.json
            zip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2)));
            // Add chapter content
            for (let i = 0; i < chapters.length; i++) {
                const chapter = chapters[i];
                const chapterFilename = `content/chapter_${String(i + 1).padStart(2, '0')}.json`;
                zip.addFile(chapterFilename, Buffer.from(JSON.stringify(chapter, null, 2)));
            }
            // Add assets if they exist
            await this.addAssets(zip, assetsBasePath, manifest);
            // Write the ZIP file
            const outputPath = this.options.outputPath.endsWith('.lume')
                ? this.options.outputPath
                : `${this.options.outputPath}.lume`;
            zip.writeZip(outputPath);
            // Get file size
            const stats = fs.statSync(outputPath);
            return {
                success: true,
                outputPath,
                sizeBytes: stats.size,
                errors: this.errors,
                warnings: this.warnings,
                manifest,
                chaptersCompiled: chapters.length,
            };
        }
        catch (error) {
            this.errors.push(`Bundle creation failed: ${error.message}`);
            return {
                success: false,
                errors: this.errors,
                warnings: this.warnings,
                chaptersCompiled: chapters.length,
            };
        }
    }
    /**
     * Build the manifest.json structure
     */
    buildManifest(frontMatter, chapters, coverPath) {
        const totalWordCount = chapters.reduce((sum, ch) => {
            // Count words in blocks
            const blockWords = ch.blocks.reduce((blockSum, block) => {
                if (block.type === 'paragraph' && 'spans' in block) {
                    const spanWords = block.spans
                        .reduce((spanSum, span) => spanSum + (span.content ? span.content.split(/\s+/).length : 0), 0);
                    return blockSum + spanWords;
                }
                if (block.type === 'heading' && 'text' in block) {
                    return blockSum + block.text.split(/\s+/).length;
                }
                return blockSum;
            }, 0);
            return sum + blockWords;
        }, 0);
        // Calculate reading time (avg 200 words per minute)
        const readingTimeMinutes = Math.max(1, Math.round(totalWordCount / 200));
        // Build chapter index
        const chapterIndex = chapters.map((ch, idx) => ({
            id: ch.id,
            title: ch.title,
            order: idx + 1,
            file: `content/chapter_${String(idx + 1).padStart(2, '0')}.json`,
            scene: ch.scene,
            mood: ch.mood,
            word_count: 0, // Will be calculated per chapter
            reading_time_minutes: 0, // Will be calculated per chapter
        }));
        // Calculate per-chapter stats
        for (let i = 0; i < chapters.length; i++) {
            const ch = chapters[i];
            const chWordCount = ch.blocks.reduce((sum, block) => {
                if (block.type === 'paragraph' && 'spans' in block) {
                    return sum + block.spans
                        .reduce((spanSum, span) => spanSum + (span.content ? span.content.split(/\s+/).length : 0), 0);
                }
                if (block.type === 'heading' && 'text' in block) {
                    return sum + block.text.split(/\s+/).length;
                }
                return sum;
            }, 0);
            chapterIndex[i].word_count = chWordCount;
            chapterIndex[i].reading_time_minutes = Math.max(1, Math.round(chWordCount / 200));
        }
        const manifest = {
            lume_version: '1.0',
            format: 'lume',
            metadata: {
                ...frontMatter.metadata,
                reading_time_minutes: readingTimeMinutes,
            },
            cover: coverPath ? path.basename(coverPath) : 'cover.webp',
            fonts: this.buildFontConfig(frontMatter),
            chapters: chapterIndex,
            custom_scenes: frontMatter.customScenes || [],
            settings: {
                default_font_size: 100,
                default_ambient_volume: 0.3,
                allow_particle_disable: true,
                allow_animation_disable: true,
            },
        };
        return manifest;
    }
    /**
     * Build font configuration
     */
    buildFontConfig(frontMatter) {
        const fonts = {};
        if (frontMatter.fontBody) {
            fonts.body = {
                name: frontMatter.fontBody,
                file: `assets/fonts/${frontMatter.fontBody}-Regular.woff2`,
                weight: 400,
            };
        }
        if (frontMatter.fontHeading) {
            fonts.heading = {
                name: frontMatter.fontHeading,
                file: `assets/fonts/${frontMatter.fontHeading}-Regular.woff2`,
                weight: 400,
            };
        }
        return Object.keys(fonts).length > 0 ? fonts : undefined;
    }
    /**
     * Add cover image to the bundle
     */
    async addCoverImage(zip, manifest, assetsBasePath) {
        // Check multiple possible cover paths
        const possiblePaths = [
            manifest.cover,
            path.join(assetsBasePath, manifest.cover),
            path.join(assetsBasePath, 'cover.webp'),
            path.join(assetsBasePath, 'cover.jpg'),
            path.join(assetsBasePath, 'cover.png'),
        ].filter(Boolean);
        for (const coverPath of possiblePaths) {
            if (fs.existsSync(coverPath)) {
                const data = fs.readFileSync(coverPath);
                zip.addFile('cover.webp', data);
                return coverPath;
            }
        }
        this.warnings.push(`Cover image not found: ${manifest.cover}`);
        return null;
    }
    /**
     * Add assets to the bundle
     */
    async addAssets(zip, assetsBasePath, manifest) {
        const assetsPath = path.join(assetsBasePath, 'assets');
        if (!fs.existsSync(assetsPath)) {
            this.warnings.push('No assets folder found');
            return;
        }
        // Add images
        const imagesPath = path.join(assetsPath, 'images');
        if (fs.existsSync(imagesPath)) {
            const imageFiles = fs.readdirSync(imagesPath);
            for (const file of imageFiles) {
                const filePath = path.join(imagesPath, file);
                const data = fs.readFileSync(filePath);
                zip.addFile(`assets/images/${file}`, data);
            }
        }
        // Add audio (with size check)
        const audioPath = path.join(assetsPath, 'audio');
        if (fs.existsSync(audioPath)) {
            const audioFiles = fs.readdirSync(audioPath);
            for (const file of audioFiles) {
                const filePath = path.join(audioPath, file);
                const stats = fs.statSync(filePath);
                // Warn if audio exceeds 2MB
                if (stats.size > 2 * 1024 * 1024) {
                    this.warnings.push(`Audio file exceeds 2MB: ${file}`);
                }
                const data = fs.readFileSync(filePath);
                zip.addFile(`assets/audio/${file}`, data);
            }
        }
        // Add fonts
        const fontsPath = path.join(assetsPath, 'fonts');
        if (fs.existsSync(fontsPath)) {
            const fontFiles = fs.readdirSync(fontsPath);
            for (const file of fontFiles) {
                const filePath = path.join(fontsPath, file);
                const data = fs.readFileSync(filePath);
                zip.addFile(`assets/fonts/${file}`, data);
            }
        }
    }
    /**
     * Inspect a .lume bundle (read contents without extracting)
     */
    static inspect(bundlePath) {
        const errors = [];
        try {
            if (!fs.existsSync(bundlePath)) {
                return { entries: [], errors: [`Bundle not found: ${bundlePath}`] };
            }
            const zip = new adm_zip_1.default(bundlePath);
            const entries = zip.getEntries().map(e => e.entryName);
            // Try to read manifest
            let manifest;
            const manifestEntry = zip.getEntry('manifest.json');
            if (manifestEntry) {
                try {
                    const data = manifestEntry.getData().toString('utf8');
                    manifest = JSON.parse(data);
                }
                catch (e) {
                    errors.push(`Failed to parse manifest.json: ${e.message}`);
                }
            }
            else {
                errors.push('No manifest.json found in bundle');
            }
            return { manifest, entries, errors };
        }
        catch (error) {
            return { entries: [], errors: [`Failed to inspect bundle: ${error.message}`] };
        }
    }
}
exports.Bundler = Bundler;
//# sourceMappingURL=bundler.js.map