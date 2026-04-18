"use strict";
/**
 * Validator
 * Implements strict checks for scene/mood references, asset existence, and audio file size limits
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.Validator = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// Built-in scene definitions and their valid moods
const BUILT_IN_SCENES = {
    forest: ['contemplative', 'tense', 'hopeful'],
    ocean: ['vast', 'stormy', 'calm'],
    fire: ['smoldering', 'blazing', 'dying'],
    snow: ['still', 'blizzard', 'thaw'],
    void: ['dreamlike', 'nightmare', 'awakening'],
    desert: [], // Uses defaults
    city: [],
    dawn: [],
};
// Valid FX effects
const VALID_FX_EFFECTS = [
    'rumble', 'flash', 'wind', 'rain', 'fog', 'vignette',
    'pulse', 'ripple', 'shockwave', 'dim', 'text_reveal'
];
// Valid divider styles
const VALID_DIVIDER_STYLES = [
    'line', 'ripple', 'spark', 'ember', 'snowflake', 'wave', 'ink', 'none'
];
// Valid beat styles
const VALID_BEAT_STYLES = ['pause', 'breathe', 'heartbeat'];
// Valid inline style classes
const VALID_INLINE_CLASSES = [
    'glow', 'whisper', 'emphasis', 'heavy', 'redacted', 'fade-in', 'echo'
];
// Max audio file size: 2MB
const MAX_AUDIO_SIZE_BYTES = 2 * 1024 * 1024;
class Validator {
    basePath;
    errors = [];
    warnings = [];
    constructor(basePath = process.cwd()) {
        this.basePath = basePath;
    }
    /**
     * Validate the entire book
     */
    validateBook(manifest, chapters, assetsPath) {
        this.errors = [];
        this.warnings = [];
        const basePath = assetsPath || this.basePath;
        // Validate manifest
        this.validateManifest(manifest);
        // Collect all valid scene IDs (built-in + custom)
        const validScenes = this.getValidScenes(manifest.custom_scenes);
        // Collect all valid mood mappings
        const validMoods = this.getValidMoods(manifest.custom_scenes);
        // Validate each chapter
        for (const chapter of chapters) {
            this.validateChapterInternal(chapter, validScenes, validMoods, basePath);
        }
        // Check chapter IDs match manifest
        this.validateChapterManifestAlignment(manifest, chapters);
        return {
            valid: this.errors.length === 0,
            errors: this.errors,
            warnings: this.warnings,
        };
    }
    /**
     * Validate manifest structure
     */
    validateManifest(manifest) {
        if (!manifest.lume_version) {
            this.errors.push({
                type: 'error',
                code: 'MANIFEST_MISSING_VERSION',
                message: 'manifest.json must have lume_version field',
            });
        }
        if (!manifest.metadata?.title) {
            this.errors.push({
                type: 'error',
                code: 'MANIFEST_MISSING_TITLE',
                message: 'manifest.json metadata must have title',
            });
        }
        if (!manifest.metadata?.author) {
            this.errors.push({
                type: 'error',
                code: 'MANIFEST_MISSING_AUTHOR',
                message: 'manifest.json metadata must have author',
            });
        }
        if (!manifest.chapters || manifest.chapters.length === 0) {
            this.errors.push({
                type: 'error',
                code: 'MANIFEST_NO_CHAPTERS',
                message: 'manifest.json must have at least one chapter',
            });
        }
        // Validate cover image exists
        if (manifest.cover) {
            const coverPath = path.join(this.basePath, manifest.cover);
            if (!fs.existsSync(coverPath)) {
                this.errors.push({
                    type: 'error',
                    code: 'ASSET_COVER_MISSING',
                    message: `Cover image not found: ${manifest.cover}`,
                });
            }
        }
    }
    /**
     * Validate a single chapter internally
     */
    validateChapterInternal(chapter, validScenes, validMoods, assetsPath) {
        // Validate scene reference
        if (!validScenes.has(chapter.scene)) {
            this.errors.push({
                type: 'error',
                code: 'CHAPTER_INVALID_SCENE',
                message: `Chapter "${chapter.title}" references unknown scene: ${chapter.scene}`,
                context: chapter.id,
            });
        }
        // Validate mood reference
        if (chapter.mood) {
            const sceneMoods = validMoods.get(chapter.scene);
            if (sceneMoods && !sceneMoods.has(chapter.mood) && sceneMoods.size > 0) {
                this.warnings.push({
                    type: 'warning',
                    code: 'CHAPTER_UNKNOWN_MOOD',
                    message: `Chapter "${chapter.title}" uses mood "${chapter.mood}" which may not be defined for scene "${chapter.scene}"`,
                    context: chapter.id,
                });
            }
        }
        // Validate ambient audio if present
        if (chapter.ambient_audio) {
            this.validateAudioFile(chapter.ambient_audio, assetsPath, chapter.id);
        }
        // Validate blocks
        for (const block of chapter.blocks) {
            this.validateBlock(block, assetsPath, chapter.id);
        }
    }
    /**
     * Validate a block
     */
    validateBlock(block, assetsPath, chapterId) {
        switch (block.type) {
            case 'beat':
                if (!VALID_BEAT_STYLES.includes(block.style)) {
                    this.warnings.push({
                        type: 'warning',
                        code: 'BLOCK_UNKNOWN_BEAT_STYLE',
                        message: `Unknown beat style: ${block.style}`,
                        context: chapterId,
                    });
                }
                break;
            case 'fx':
                if (!VALID_FX_EFFECTS.includes(block.effect)) {
                    this.warnings.push({
                        type: 'warning',
                        code: 'BLOCK_UNKNOWN_FX',
                        message: `Unknown FX effect: ${block.effect}`,
                        context: chapterId,
                    });
                }
                break;
            case 'divider':
                if (!VALID_DIVIDER_STYLES.includes(block.style)) {
                    this.warnings.push({
                        type: 'warning',
                        code: 'BLOCK_UNKNOWN_DIVIDER',
                        message: `Unknown divider style: ${block.style}`,
                        context: chapterId,
                    });
                }
                break;
            case 'image':
                if (block.src) {
                    const imagePath = path.join(assetsPath, 'images', block.src);
                    if (!fs.existsSync(imagePath)) {
                        this.errors.push({
                            type: 'error',
                            code: 'ASSET_IMAGE_MISSING',
                            message: `Image not found: ${block.src}`,
                            context: chapterId,
                        });
                    }
                }
                break;
        }
        // Validate spans in paragraphs
        if (block.type === 'paragraph' && 'spans' in block) {
            const paragraphBlock = block;
            for (const span of paragraphBlock.spans) {
                if (span.type === 'styled' && span.classes) {
                    for (const cls of span.classes) {
                        if (!VALID_INLINE_CLASSES.includes(cls)) {
                            this.warnings.push({
                                type: 'warning',
                                code: 'SPAN_UNKNOWN_CLASS',
                                message: `Unknown inline style class: .${cls}`,
                                context: chapterId,
                            });
                        }
                    }
                }
            }
        }
    }
    /**
     * Validate audio file existence and size
     */
    validateAudioFile(audioPath, assetsPath, chapterId) {
        const fullPath = path.join(assetsPath, 'audio', audioPath);
        if (!fs.existsSync(fullPath)) {
            this.errors.push({
                type: 'error',
                code: 'ASSET_AUDIO_MISSING',
                message: `Audio file not found: ${audioPath}`,
                context: chapterId,
            });
            return;
        }
        // Check file size
        const stats = fs.statSync(fullPath);
        if (stats.size > MAX_AUDIO_SIZE_BYTES) {
            this.errors.push({
                type: 'error',
                code: 'ASSET_AUDIO_TOO_LARGE',
                message: `Audio file exceeds 2MB limit: ${audioPath} (${Math.round(stats.size / 1024 / 1024 * 100) / 100}MB)`,
                context: chapterId,
            });
        }
        // Check file extension
        if (!audioPath.toLowerCase().endsWith('.ogg')) {
            this.warnings.push({
                type: 'warning',
                code: 'ASSET_AUDIO_FORMAT',
                message: `Audio file should be OGG format: ${audioPath}`,
                context: chapterId,
            });
        }
    }
    /**
     * Validate chapter IDs align between manifest and chapter files
     */
    validateChapterManifestAlignment(manifest, chapters) {
        const manifestIds = new Set(manifest.chapters.map(c => c.id));
        const chapterIds = new Set(chapters.map(c => c.id));
        for (const ch of manifest.chapters) {
            if (!chapterIds.has(ch.id)) {
                this.errors.push({
                    type: 'error',
                    code: 'MANIFEST_CHAPTER_MISSING',
                    message: `Chapter "${ch.id}" in manifest but no corresponding chapter file found`,
                });
            }
        }
        for (const ch of chapters) {
            if (!manifestIds.has(ch.id)) {
                this.warnings.push({
                    type: 'warning',
                    code: 'CHAPTER_NOT_IN_MANIFEST',
                    message: `Chapter "${ch.id}" exists but is not listed in manifest`,
                });
            }
        }
    }
    /**
     * Get valid scene IDs (built-in + custom)
     */
    getValidScenes(customScenes) {
        const scenes = new Set(Object.keys(BUILT_IN_SCENES));
        for (const cs of customScenes) {
            scenes.add(cs.id);
        }
        return scenes;
    }
    /**
     * Get valid mood mappings
     */
    getValidMoods(customScenes) {
        const moods = new Map();
        // Add built-in scene moods
        for (const [scene, sceneMoods] of Object.entries(BUILT_IN_SCENES)) {
            moods.set(scene, new Set(sceneMoods));
        }
        // Custom scenes inherit from their base scene or define their own
        // For now, custom scenes accept any mood (flexible design)
        for (const cs of customScenes) {
            moods.set(cs.id, new Set()); // Empty set = any mood allowed
        }
        return moods;
    }
    /**
     * Validate a single chapter in isolation
     */
    validateChapter(chapter, availableScenes) {
        this.errors = [];
        this.warnings = [];
        const validScenes = new Set(availableScenes || Object.keys(BUILT_IN_SCENES));
        const validMoods = this.getValidMoods([]);
        this.validateChapterInternal(chapter, validScenes, validMoods, this.basePath);
        return {
            valid: this.errors.length === 0,
            errors: this.errors,
            warnings: this.warnings,
        };
    }
}
exports.Validator = Validator;
//# sourceMappingURL=validator.js.map