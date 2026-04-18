/**
 * AST Parser
 * Converts tokens into a hierarchical Tree: BookNode > ChapterNode > BlockNode > SpanNode
 */

import { 
  Token, TokenType, Tokenizer, ChapterDirectiveData 
} from './tokenizer.js';
import { 
  Chapter, Block, Span, 
  HeadingBlock, ParagraphBlock, BeatBlock, FXBlock, 
  DividerBlock, ImageBlock, FootnoteRefBlock,
  TextSpan, StyledSpan, EmSpan, StrongSpan, FootnoteSpan,
  FXParams, TextRevealType
} from '../schema/index.js';

// AST Node Types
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

export type BlockNode = 
  | HeadingBlockNode
  | ParagraphBlockNode
  | BeatBlockNode
  | FXBlockNode
  | DividerBlockNode
  | ImageBlockNode
  | FootnoteRefBlockNode;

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

export class ASTParser {
  private tokens: Token[] = [];
  private current: number = 0;
  private tokenizer: Tokenizer;

  constructor() {
    this.tokenizer = new Tokenizer();
  }

  /**
   * Parse LumeDown content into AST
   */
  parse(content: string): BookNode {
    this.tokens = this.tokenizer.tokenize(content);
    this.current = 0;

    const chapters: ChapterNode[] = [];
    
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
  private parseChapter(): ChapterNode | null {
    // Skip until we find a chapter break or chapter directive
    while (!this.isAtEnd() && this.peek().type !== TokenType.CHAPTER_BREAK) {
      this.advance();
    }

    if (this.isAtEnd()) return null;

    // Consume chapter break
    this.advance(); // CHAPTER_BREAK

    // Must have @chapter directive
    if (!this.check(TokenType.DIRECTIVE_CHAPTER)) {
      throw new Error(`Expected @chapter directive at line ${this.peek().line}`);
    }

    const chapterToken = this.advance();
    const chapterData = chapterToken.metadata?.parsed as ChapterDirectiveData;

    if (!chapterData.id || !chapterData.title || !chapterData.scene || !chapterData.mood) {
      throw new Error(`@chapter directive missing required fields (id, title, scene, mood) at line ${chapterToken.line}`);
    }

    const blocks: BlockNode[] = [];

    // Parse blocks until next chapter break or EOF
    while (!this.isAtEnd() && this.peek().type !== TokenType.CHAPTER_BREAK) {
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
  private parseBlock(): BlockNode | null {
    const token = this.peek();

    switch (token.type) {
      case TokenType.HEADING:
        return this.parseHeadingBlock();

      case TokenType.TEXT:
      case TokenType.INLINE_STYLE:
      case TokenType.EMPHASIS:
      case TokenType.STRONG:
      case TokenType.FOOTNOTE_REF:
        return this.parseParagraphBlock();

      case TokenType.DIRECTIVE_BEAT:
        return this.parseBeatBlock();

      case TokenType.DIRECTIVE_FX:
        return this.parseFXBlock();

      case TokenType.DIRECTIVE_DIVIDER:
        return this.parseDividerBlock();

      case TokenType.DIRECTIVE_FOOTNOTE:
        this.advance(); // Skip footnote definitions for now
        return null;

      case TokenType.PARAGRAPH_BREAK:
        this.advance(); // Skip empty lines
        return null;

      case TokenType.EOF:
        return null;

      default:
        this.advance(); // Skip unrecognized tokens
        return null;
    }
  }

  /**
   * Parse a heading block
   */
  private parseHeadingBlock(): HeadingBlockNode {
    const token = this.advance();
    return {
      type: 'heading',
      level: (token.metadata?.level as 1 | 2) || 1,
      text: token.value,
      reveal: 'default',
    };
  }

  /**
   * Parse a paragraph block (collects consecutive inline tokens)
   */
  private parseParagraphBlock(): ParagraphBlockNode {
    const spans: SpanNode[] = [];

    // Collect consecutive inline content tokens
    while (!this.isAtEnd()) {
      const token = this.peek();

      // Stop at block-level boundaries
      if (
        token.type === TokenType.PARAGRAPH_BREAK ||
        token.type === TokenType.HEADING ||
        token.type === TokenType.DIRECTIVE_BEAT ||
        token.type === TokenType.DIRECTIVE_FX ||
        token.type === TokenType.DIRECTIVE_DIVIDER ||
        token.type === TokenType.DIRECTIVE_CHAPTER ||
        token.type === TokenType.CHAPTER_BREAK ||
        token.type === TokenType.EOF
      ) {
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
  private parseSpan(): SpanNode | null {
    const token = this.advance();

    switch (token.type) {
      case TokenType.TEXT:
        return { type: 'text', content: token.value };

      case TokenType.INLINE_STYLE:
        return {
          type: 'styled',
          content: token.metadata?.content as string || token.value,
          classes: (token.metadata?.classes as string[]) || [],
        };

      case TokenType.EMPHASIS:
        return {
          type: 'em',
          content: token.metadata?.content as string || token.value,
        };

      case TokenType.STRONG:
        return {
          type: 'strong',
          content: token.metadata?.content as string || token.value,
        };

      case TokenType.FOOTNOTE_REF:
        return {
          type: 'footnote',
          id: token.metadata?.id as string || '',
        };

      default:
        return null;
    }
  }

  /**
   * Parse a beat directive block
   */
  private parseBeatBlock(): BeatBlockNode {
    const token = this.advance();
    const parsed = token.metadata?.parsed as { style: string; duration_ms?: number };

    return {
      type: 'beat',
      style: parsed.style,
      duration_ms: parsed.duration_ms,
    };
  }

  /**
   * Parse an FX directive block
   */
  private parseFXBlock(): FXBlockNode {
    const token = this.advance();
    const parsed = token.metadata?.parsed as { effect: string; params: FXParams };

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
  private parseDividerBlock(): DividerBlockNode {
    const token = this.advance();
    const parsed = token.metadata?.parsed as { style: string };

    return {
      type: 'divider',
      style: parsed.style,
    };
  }

  /**
   * Convert AST to Chapter JSON schema
   */
  toChapterJSON(chapterNode: ChapterNode): Chapter {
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
  private blockNodeToJSON(blockNode: BlockNode): Block {
    switch (blockNode.type) {
      case 'heading':
        return blockNode as HeadingBlock;

      case 'paragraph':
        return {
          type: 'paragraph',
          spans: blockNode.spans.map(span => this.spanNodeToJSON(span)),
          reveal: blockNode.reveal,
        };

      case 'beat':
        return {
          type: 'beat',
          style: blockNode.style as import('../schema/chapter.js').BeatStyle,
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
          style: blockNode.style as import('../schema/chapter.js').DividerStyle,
        };

      default:
        throw new Error(`Unknown block type: ${(blockNode as {type: string}).type}`);
    }
  }

  /**
   * Convert SpanNode to Span schema
   */
  private spanNodeToJSON(spanNode: SpanNode): Span {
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
        throw new Error(`Unknown span type: ${(spanNode as {type: string}).type}`);
    }
  }

  // Helper methods
  private peek(): Token {
    return this.tokens[this.current] || this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.current++;
    return this.tokens[this.current - 1];
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private check(type: TokenType): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === type;
  }
}
