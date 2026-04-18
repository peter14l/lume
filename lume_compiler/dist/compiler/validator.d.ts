/**
 * Validator
 * Implements strict checks for scene/mood references, asset existence, and audio file size limits
 */
import { Chapter, Manifest } from '../schema/index.js';
export interface ValidationError {
    type: 'error' | 'warning';
    code: string;
    message: string;
    context?: string;
}
export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
    warnings: ValidationError[];
}
export declare class Validator {
    private basePath;
    private errors;
    private warnings;
    constructor(basePath?: string);
    /**
     * Validate the entire book
     */
    validateBook(manifest: Manifest, chapters: Chapter[], assetsPath?: string): ValidationResult;
    /**
     * Validate manifest structure
     */
    private validateManifest;
    /**
     * Validate a single chapter internally
     */
    private validateChapterInternal;
    /**
     * Validate a block
     */
    private validateBlock;
    /**
     * Validate audio file existence and size
     */
    private validateAudioFile;
    /**
     * Validate chapter IDs align between manifest and chapter files
     */
    private validateChapterManifestAlignment;
    /**
     * Get valid scene IDs (built-in + custom)
     */
    private getValidScenes;
    /**
     * Get valid mood mappings
     */
    private getValidMoods;
    /**
     * Validate a single chapter in isolation
     */
    validateChapter(chapter: Chapter, availableScenes?: string[]): ValidationResult;
}
//# sourceMappingURL=validator.d.ts.map