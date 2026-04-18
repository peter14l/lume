/**
 * AST Parser
 * Converts tokens into a hierarchical Tree: BookNode > ChapterNode > BlockNode > SpanNode
 */
import { Chapter, FXParams, TextRevealType } from '../schema/index.js';
export interface BookNode {
    type: 'book';
    chapters: ChapterNode[];
}
export interface ChapterNode {
    type: 'chapter';
    id: string;
    title: string;
    scene: string;
    mood: string;
    transition_in: string;
    transition_out: string;
    ambient_audio: string | null;
    ambient_volume: number;
    blocks: BlockNode[];
}
export type BlockNode = HeadingBlockNode | ParagraphBlockNode | BeatBlockNode | FXBlockNode | DividerBlockNode | ImageBlockNode | FootnoteRefBlockNode;
export interface BaseBlockNode {
    type: string;
}
export interface HeadingBlockNode extends BaseBlockNode {
    type: 'heading';
    level: 1 | 2;
    text: string;
    reveal: TextRevealType;
}
export interface ParagraphBlockNode extends BaseBlockNode {
    type: 'paragraph';
    spans: SpanNode[];
    reveal: TextRevealType;
}
export interface BeatBlockNode extends BaseBlockNode {
    type: 'beat';
    style: string;
    duration_ms?: number;
}
export interface FXBlockNode extends BaseBlockNode {
    type: 'fx';
    effect: string;
    params: FXParams;
}
export interface DividerBlockNode extends BaseBlockNode {
    type: 'divider';
    style: string;
}
export interface ImageBlockNode extends BaseBlockNode {
    type: 'image';
    src: string;
    alt?: string;
}
export interface FootnoteRefBlockNode extends BaseBlockNode {
    type: 'footnote_ref';
    id: string;
}
export type SpanNode = TextSpanNode | StyledSpanNode | EmSpanNode | StrongSpanNode | FootnoteSpanNode;
export interface BaseSpanNode {
    type: string;
}
export interface TextSpanNode extends BaseSpanNode {
    type: 'text';
    content: string;
}
export interface StyledSpanNode extends BaseSpanNode {
    type: 'styled';
    content: string;
    classes: string[];
}
export interface EmSpanNode extends BaseSpanNode {
    type: 'em';
    content: string;
}
export interface StrongSpanNode extends BaseSpanNode {
    type: 'strong';
    content: string;
}
export interface FootnoteSpanNode extends BaseSpanNode {
    type: 'footnote';
    id: string;
}
export declare class ASTParser {
    private tokens;
    private current;
    private tokenizer;
    constructor();
    /**
     * Parse LumeDown content into AST
     */
    parse(content: string): BookNode;
    /**
     * Parse a single chapter
     */
    private parseChapter;
    /**
     * Parse a block-level element
     */
    private parseBlock;
    /**
     * Parse a heading block
     */
    private parseHeadingBlock;
    /**
     * Parse a paragraph block (collects consecutive inline tokens)
     */
    private parseParagraphBlock;
    /**
     * Parse a span element
     */
    private parseSpan;
    /**
     * Parse a beat directive block
     */
    private parseBeatBlock;
    /**
     * Parse an FX directive block
     */
    private parseFXBlock;
    /**
     * Parse a divider directive block
     */
    private parseDividerBlock;
    /**
     * Convert AST to Chapter JSON schema
     */
    toChapterJSON(chapterNode: ChapterNode): Chapter;
    /**
     * Convert BlockNode to Block schema
     */
    private blockNodeToJSON;
    /**
     * Convert SpanNode to Span schema
     */
    private spanNodeToJSON;
    private peek;
    private advance;
    private isAtEnd;
    private check;
}
//# sourceMappingURL=parser.d.ts.map