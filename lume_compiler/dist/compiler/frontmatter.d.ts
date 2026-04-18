/**
 * Front Matter Parser
 * Extracts YAML metadata and custom_scenes from LumeDown files
 */
import { CustomScene, BookMetadata } from '../schema/index.js';
export interface FrontMatterResult {
    metadata: BookMetadata;
    customScenes: CustomScene[];
    fontBody?: string;
    fontHeading?: string;
    cover?: string;
}
export interface RawFrontMatter {
    title?: string;
    author?: string;
    language?: string;
    description?: string;
    publisher?: string;
    published_date?: string;
    isbn?: string;
    tags?: string[];
    cover?: string;
    font_body?: string;
    font_heading?: string;
    custom_scenes?: CustomScene[];
    [key: string]: unknown;
}
export declare class FrontMatterParser {
    private static readonly FRONT_MATTER_REGEX;
    /**
     * Parse front matter from LumeDown content
     */
    parse(content: string): {
        frontMatter: FrontMatterResult;
        remainingContent: string;
    };
    /**
     * Extract metadata from raw front matter
     */
    private extractMetadata;
    /**
     * Generate a UUID v4
     */
    private generateUUID;
    /**
     * Check if content has valid front matter
     */
    hasFrontMatter(content: string): boolean;
}
//# sourceMappingURL=frontmatter.d.ts.map