/**
 * Tokenizer
 * Regex-based tokenizer for LumeDown directives and inline styles
 */
export declare enum TokenType {
    CHAPTER_BREAK = "CHAPTER_BREAK",
    PARAGRAPH_BREAK = "PARAGRAPH_BREAK",
    DIRECTIVE_CHAPTER = "DIRECTIVE_CHAPTER",
    DIRECTIVE_BEAT = "DIRECTIVE_BEAT",
    DIRECTIVE_FX = "DIRECTIVE_FX",
    DIRECTIVE_TRANSITION = "DIRECTIVE_TRANSITION",
    DIRECTIVE_DIVIDER = "DIRECTIVE_DIVIDER",
    DIRECTIVE_FOOTNOTE = "DIRECTIVE_FOOTNOTE",
    HEADING = "HEADING",
    TEXT = "TEXT",
    INLINE_STYLE = "INLINE_STYLE",
    EMPHASIS = "EMPHASIS",
    STRONG = "STRONG",
    FOOTNOTE_REF = "FOOTNOTE_REF",
    EOF = "EOF"
}
export interface Token {
    type: TokenType;
    value: string;
    raw: string;
    line: number;
    column: number;
    metadata?: Record<string, unknown>;
}
export interface ChapterDirectiveData {
    id: string;
    title: string;
    scene: string;
    mood: string;
    transition_in?: string;
    transition_out?: string;
    ambient_audio?: string;
    ambient_volume?: number;
}
export declare class Tokenizer {
    private content;
    private lines;
    private currentLine;
    private currentColumn;
    private inChapter;
    /**
     * Tokenize LumeDown content
     */
    tokenize(content: string): Token[];
    /**
     * Tokenize a single line
     */
    private tokenizeLine;
    /**
     * Parse a directive line
     */
    private parseDirective;
    /**
     * Parse @chapter directive parameters
     */
    private parseChapterDirective;
    /**
     * Parse @beat directive
     */
    private parseBeatDirective;
    /**
     * Parse @fx directive
     */
    private parseFXDirective;
    /**
     * Parse @transition directive
     */
    private parseTransitionDirective;
    /**
     * Parse @divider directive
     */
    private parseDividerDirective;
    /**
     * Parse @footnote directive
     */
    private parseFootnoteDirective;
    /**
     * Parse heading line
     */
    private parseHeading;
    /**
     * Parse inline content (spans, emphasis, inline styles)
     */
    private parseInlineContent;
    /**
     * Parse duration string (e.g., "800ms", "2s") to milliseconds
     */
    private parseDuration;
    /**
     * Create a token
     */
    private createToken;
}
//# sourceMappingURL=tokenizer.d.ts.map