"use strict";
/**
 * Front Matter Parser
 * Extracts YAML metadata and custom_scenes from LumeDown files
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FrontMatterParser = void 0;
const js_yaml_1 = __importDefault(require("js-yaml"));
class FrontMatterParser {
    static FRONT_MATTER_REGEX = /^---\s*\n([\s\S]*?)\n---chapter---\s*\n/;
    /**
     * Parse front matter from LumeDown content
     */
    parse(content) {
        const match = content.match(FrontMatterParser.FRONT_MATTER_REGEX);
        if (!match) {
            throw new Error('No front matter found. LumeDown files must start with YAML front matter delimited by ---');
        }
        const yamlContent = match[1];
        const remainingContent = content.slice(match[0].length);
        const raw = js_yaml_1.default.load(yamlContent);
        const frontMatter = {
            metadata: this.extractMetadata(raw),
            customScenes: raw.custom_scenes || [],
            fontBody: raw.font_body,
            fontHeading: raw.font_heading,
            cover: raw.cover,
        };
        return { frontMatter, remainingContent };
    }
    /**
     * Extract metadata from raw front matter
     */
    extractMetadata(raw) {
        if (!raw.title) {
            throw new Error('Front matter must include "title"');
        }
        if (!raw.author) {
            throw new Error('Front matter must include "author"');
        }
        return {
            id: this.generateUUID(),
            title: raw.title,
            author: raw.author,
            language: raw.language || 'en',
            description: raw.description,
            publisher: raw.publisher,
            published_date: raw.published_date,
            isbn: raw.isbn,
            tags: raw.tags || [],
        };
    }
    /**
     * Generate a UUID v4
     */
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
    /**
     * Check if content has valid front matter
     */
    hasFrontMatter(content) {
        return FrontMatterParser.FRONT_MATTER_REGEX.test(content);
    }
}
exports.FrontMatterParser = FrontMatterParser;
//# sourceMappingURL=frontmatter.js.map