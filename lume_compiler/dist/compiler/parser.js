"use strict";
/**
 * AST Parser
 * Converts tokens into a hierarchical Tree: BookNode > ChapterNode > BlockNode > SpanNode
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ASTParser = void 0;
const tokenizer_js_1 = require("./tokenizer.js");
class ASTParser {
    tokens = [];
    current = 0;
    tokenizer;
    constructor() {
        this.tokenizer = new tokenizer_js_1.Tokenizer();
    }
    /**
     * Parse LumeDown content into AST
     */
    parse(content) {
        this.tokens = this.tokenizer.tokenize(content);
        this.current = 0;
        const chapters = [];
        while (!this.isAtEnd()) {
            const chapter = this.parseChapter();
            if (chapter) {
                chapters.push(chapter);
            }
        }
        return { type: 'book', chapters };
    }
    /**
     * Parse a single chapter
     */
    parseChapter() {
        // Skip until we find a chapter break or chapter directive
        while (!this.isAtEnd() && this.peek().type !== tokenizer_js_1.TokenType.CHAPTER_BREAK) {
            this.advance();
        }
        if (this.isAtEnd())
            return null;
        // Consume chapter break
        this.advance(); // CHAPTER_BREAK
        // Must have @chapter directive
        if (!this.check(tokenizer_js_1.TokenType.DIRECTIVE_CHAPTER)) {
            throw new Error(`Expected @chapter directive at line ${this.peek().line}`);
        }
        const chapterToken = this.advance();
        const chapterData = chapterToken.metadata?.parsed;
        if (!chapterData.id || !chapterData.title || !chapterData.scene || !chapterData.mood) {
            throw new Error(`@chapter directive missing required fields (id, title, scene, mood) at line ${chapterToken.line}`);
        }
        const blocks = [];
        // Parse blocks until next chapter break or EOF
        while (!this.isAtEnd() && this.peek().type !== tokenizer_js_1.TokenType.CHAPTER_BREAK) {
            const block = this.parseBlock();
            if (block) {
                blocks.push(block);
            }
        }
        return {
            type: 'chapter',
            id: chapterData.id,
            title: chapterData.title,
            scene: chapterData.scene,
            mood: chapterData.mood,
            transition_in: chapterData.transition_in || 'fade',
            transition_out: chapterData.transition_out || 'fade',
            ambient_audio: chapterData.ambient_audio || null,
            ambient_volume: chapterData.ambient_volume ?? 0.3,
            blocks,
        };
    }
    /**
     * Parse a block-level element
     */
    parseBlock() {
        const token = this.peek();
        switch (token.type) {
            case tokenizer_js_1.TokenType.HEADING:
                return this.parseHeadingBlock();
            case tokenizer_js_1.TokenType.TEXT:
            case tokenizer_js_1.TokenType.INLINE_STYLE:
            case tokenizer_js_1.TokenType.EMPHASIS:
            case tokenizer_js_1.TokenType.STRONG:
            case tokenizer_js_1.TokenType.FOOTNOTE_REF:
                return this.parseParagraphBlock();
            case tokenizer_js_1.TokenType.DIRECTIVE_BEAT:
                return this.parseBeatBlock();
            case tokenizer_js_1.TokenType.DIRECTIVE_FX:
                return this.parseFXBlock();
            case tokenizer_js_1.TokenType.DIRECTIVE_DIVIDER:
                return this.parseDividerBlock();
            case tokenizer_js_1.TokenType.DIRECTIVE_FOOTNOTE:
                this.advance(); // Skip footnote definitions for now
                return null;
            case tokenizer_js_1.TokenType.PARAGRAPH_BREAK:
                this.advance(); // Skip empty lines
                return null;
            case tokenizer_js_1.TokenType.EOF:
                return null;
            default:
                this.advance(); // Skip unrecognized tokens
                return null;
        }
    }
    /**
     * Parse a heading block
     */
    parseHeadingBlock() {
        const token = this.advance();
        return {
            type: 'heading',
            level: token.metadata?.level || 1,
            text: token.value,
            reveal: 'default',
        };
    }
    /**
     * Parse a paragraph block (collects consecutive inline tokens)
     */
    parseParagraphBlock() {
        const spans = [];
        // Collect consecutive inline content tokens
        while (!this.isAtEnd()) {
            const token = this.peek();
            // Stop at block-level boundaries
            if (token.type === tokenizer_js_1.TokenType.PARAGRAPH_BREAK ||
                token.type === tokenizer_js_1.TokenType.HEADING ||
                token.type === tokenizer_js_1.TokenType.DIRECTIVE_BEAT ||
                token.type === tokenizer_js_1.TokenType.DIRECTIVE_FX ||
                token.type === tokenizer_js_1.TokenType.DIRECTIVE_DIVIDER ||
                token.type === tokenizer_js_1.TokenType.DIRECTIVE_CHAPTER ||
                token.type === tokenizer_js_1.TokenType.CHAPTER_BREAK ||
                token.type === tokenizer_js_1.TokenType.EOF) {
                break;
            }
            const span = this.parseSpan();
            if (span) {
                spans.push(span);
            }
        }
        return {
            type: 'paragraph',
            spans,
            reveal: 'default',
        };
    }
    /**
     * Parse a span element
     */
    parseSpan() {
        const token = this.advance();
        switch (token.type) {
            case tokenizer_js_1.TokenType.TEXT:
                return { type: 'text', content: token.value };
            case tokenizer_js_1.TokenType.INLINE_STYLE:
                return {
                    type: 'styled',
                    content: token.metadata?.content || token.value,
                    classes: token.metadata?.classes || [],
                };
            case tokenizer_js_1.TokenType.EMPHASIS:
                return {
                    type: 'em',
                    content: token.metadata?.content || token.value,
                };
            case tokenizer_js_1.TokenType.STRONG:
                return {
                    type: 'strong',
                    content: token.metadata?.content || token.value,
                };
            case tokenizer_js_1.TokenType.FOOTNOTE_REF:
                return {
                    type: 'footnote',
                    id: token.metadata?.id || '',
                };
            default:
                return null;
        }
    }
    /**
     * Parse a beat directive block
     */
    parseBeatBlock() {
        const token = this.advance();
        const parsed = token.metadata?.parsed;
        return {
            type: 'beat',
            style: parsed.style,
            duration_ms: parsed.duration_ms,
        };
    }
    /**
     * Parse an FX directive block
     */
    parseFXBlock() {
        const token = this.advance();
        const parsed = token.metadata?.parsed;
        // Convert duration string to ms if present
        if (parsed.params?.duration && typeof parsed.params.duration === 'string') {
            const sMatch = parsed.params.duration.match(/^(\d+\.?\d*)s$/);
            if (sMatch) {
                parsed.params.duration_ms = parseFloat(sMatch[1]) * 1000;
                delete parsed.params.duration;
            }
        }
        return {
            type: 'fx',
            effect: parsed.effect,
            params: parsed.params,
        };
    }
    /**
     * Parse a divider directive block
     */
    parseDividerBlock() {
        const token = this.advance();
        const parsed = token.metadata?.parsed;
        return {
            type: 'divider',
            style: parsed.style,
        };
    }
    /**
     * Convert AST to Chapter JSON schema
     */
    toChapterJSON(chapterNode) {
        return {
            id: chapterNode.id,
            title: chapterNode.title,
            scene: chapterNode.scene,
            mood: chapterNode.mood,
            transition_in: chapterNode.transition_in,
            transition_out: chapterNode.transition_out,
            ambient_audio: chapterNode.ambient_audio,
            ambient_volume: chapterNode.ambient_volume,
            blocks: chapterNode.blocks.map(block => this.blockNodeToJSON(block)),
        };
    }
    /**
     * Convert BlockNode to Block schema
     */
    blockNodeToJSON(blockNode) {
        switch (blockNode.type) {
            case 'heading':
                return blockNode;
            case 'paragraph':
                return {
                    type: 'paragraph',
                    spans: blockNode.spans.map(span => this.spanNodeToJSON(span)),
                    reveal: blockNode.reveal,
                };
            case 'beat':
                return {
                    type: 'beat',
                    style: blockNode.style,
                    duration_ms: blockNode.duration_ms,
                };
            case 'fx':
                return {
                    type: 'fx',
                    effect: blockNode.effect,
                    params: blockNode.params,
                };
            case 'divider':
                return {
                    type: 'divider',
                    style: blockNode.style,
                };
            default:
                throw new Error(`Unknown block type: ${blockNode.type}`);
        }
    }
    /**
     * Convert SpanNode to Span schema
     */
    spanNodeToJSON(spanNode) {
        switch (spanNode.type) {
            case 'text':
                return { type: 'text', content: spanNode.content };
            case 'styled':
                return {
                    type: 'styled',
                    content: spanNode.content,
                    classes: spanNode.classes,
                };
            case 'em':
                return { type: 'em', content: spanNode.content };
            case 'strong':
                return { type: 'strong', content: spanNode.content };
            case 'footnote':
                return { type: 'footnote', id: spanNode.id };
            default:
                throw new Error(`Unknown span type: ${spanNode.type}`);
        }
    }
    // Helper methods
    peek() {
        return this.tokens[this.current] || this.tokens[this.tokens.length - 1];
    }
    advance() {
        if (!this.isAtEnd())
            this.current++;
        return this.tokens[this.current - 1];
    }
    isAtEnd() {
        return this.peek().type === tokenizer_js_1.TokenType.EOF;
    }
    check(type) {
        if (this.isAtEnd())
            return false;
        return this.peek().type === type;
    }
}
exports.ASTParser = ASTParser;
//# sourceMappingURL=parser.js.map