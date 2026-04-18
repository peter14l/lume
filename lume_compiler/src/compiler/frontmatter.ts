/**
 * Front Matter Parser
 * Extracts YAML metadata and custom_scenes from LumeDown files
 */

import yaml from 'js-yaml';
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

export class FrontMatterParser {
  private static readonly FRONT_MATTER_REGEX = /^---\s*\n([\s\S]*?)\n---chapter---\s*\n/;

  /**
   * Parse front matter from LumeDown content
   */
  parse(content: string): { frontMatter: FrontMatterResult; remainingContent: string } {
    const match = content.match(FrontMatterParser.FRONT_MATTER_REGEX);
    
    if (!match) {
      throw new Error('No front matter found. LumeDown files must start with YAML front matter delimited by ---');
    }

    const yamlContent = match[1];
    const remainingContent = content.slice(match[0].length);

    const raw = yaml.load(yamlContent) as RawFrontMatter;
    
    const frontMatter: FrontMatterResult = {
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
  private extractMetadata(raw: RawFrontMatter): BookMetadata {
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
  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /**
   * Check if content has valid front matter
   */
  hasFrontMatter(content: string): boolean {
    return FrontMatterParser.FRONT_MATTER_REGEX.test(content);
  }
}
