/**
 * Bundler
 * Serializes AST to JSON and bundles into a ZIP archive (.lume)
 */
import { Manifest, Chapter } from '../schema/index.js';
import { FrontMatterResult } from './frontmatter.js';
export interface BundleOptions {
    outputPath: string;
    sourcePath: string;
    assetsPath?: string;
    compressionLevel?: number;
}
export interface BundleResult {
    success: boolean;
    outputPath?: string;
    sizeBytes?: number;
    errors: string[];
    warnings: string[];
    manifest?: Manifest;
    chaptersCompiled: number;
}
export declare class Bundler {
    private options;
    private errors;
    private warnings;
    constructor(options: BundleOptions);
    /**
     * Create a .lume bundle from compiled chapters
     */
    bundle(frontMatter: FrontMatterResult, chapters: Chapter[], coverPath?: string): Promise<BundleResult>;
    /**
     * Build the manifest.json structure
     */
    private buildManifest;
    /**
     * Build font configuration
     */
    private buildFontConfig;
    /**
     * Add cover image to the bundle
     */
    private addCoverImage;
    /**
     * Add assets to the bundle
     */
    private addAssets;
    /**
     * Inspect a .lume bundle (read contents without extracting)
     */
    static inspect(bundlePath: string): {
        manifest?: Manifest;
        entries: string[];
        errors: string[];
    };
}
//# sourceMappingURL=bundler.d.ts.map