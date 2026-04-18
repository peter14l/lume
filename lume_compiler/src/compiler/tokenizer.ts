/**
 * Tokenizer
 * Regex-based tokenizer for LumeDown directives and inline styles
 */

export enum TokenType {
  // Structural
  CHAPTER_BREAK = 'CHAPTER_BREAK',
  PARAGRAPH_BREAK = 'PARAGRAPH_BREAK',
  
  // Directives (block-level)
  DIRECTIVE_CHAPTER = 'DIRECTIVE_CHAPTER',
  DIRECTIVE_BEAT = 'DIRECTIVE_BEAT',
  DIRECTIVE_FX = 'DIRECTIVE_FX',
  DIRECTIVE_TRANSITION = 'DIRECTIVE_TRANSITION',
  DIRECTIVE_DIVIDER = 'DIRECTIVE_DIVIDER',
  DIRECTIVE_FOOTNOTE = 'DIRECTIVE_FOOTNOTE',
  
  // Content
  HEADING = 'HEADING',
  TEXT = 'TEXT',
  INLINE_STYLE = 'INLINE_STYLE',
  EMPHASIS = 'EMPHASIS',
  STRONG = 'STRONG',
  FOOTNOTE_REF = 'FOOTNOTE_REF',
  
  // Special
  EOF = 'EOF',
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

export class Tokenizer {
  private content: string = '';
  private lines: string[] = [];
  private currentLine: number = 0;
  private currentColumn: number = 0;
  private inChapter: boolean = false;

  /**
   * Tokenize LumeDown content
   */
  tokenize(content: string): Token[] {
    this.content = content;
    this.lines = content.split('\n');
    this.currentLine = 0;
    this.currentColumn = 0;
    this.inChapter = false;

    const tokens: Token[] = [];

    for (let i = 0; i < this.lines.length; i++) {
      this.currentLine = i + 1;
      const line = this.lines[i];
      const lineTokens = this.tokenizeLine(line);
      tokens.push(...lineTokens);
    }

    tokens.push(this.createToken(TokenType.EOF, '', ''));
    return tokens;
  }

  /**
   * Tokenize a single line
   */
  private tokenizeLine(line: string): Token[] {
    const tokens: Token[] = [];

    // Chapter break
    if (line.trim() === '---chapter---') {
      tokens.push(this.createToken(TokenType.CHAPTER_BREAK, '---chapter---', line));
      this.inChapter = false;
      return tokens;
    }

    // Empty line = paragraph break (if we're in a chapter)
    if (line.trim() === '' && this.inChapter) {
      tokens.push(this.createToken(TokenType.PARAGRAPH_BREAK, '', line));
      return tokens;
    }

    // Directives
    if (line.startsWith('@')) {
      const directiveToken = this.parseDirective(line, this.currentLine - 1);
      if (directiveToken) {
        tokens.push(directiveToken);
        if (directiveToken.type === TokenType.DIRECTIVE_CHAPTER) {
          this.inChapter = true;
        }
        return tokens;
      }
    }

    // Headings
    if (line.startsWith('#')) {
      const headingToken = this.parseHeading(line);
      tokens.push(headingToken);
      return tokens;
    }

    // Regular text line (parse inline styles)
    if (line.trim() !== '') {
      const inlineTokens = this.parseInlineContent(line);
      tokens.push(...inlineTokens);
    }

    return tokens;
  }

  /**
   * Parse a directive line
   */
  private parseDirective(line: string, lineIndex?: number): Token | null {
    const directiveMatch = line.match(/^@(\w+)\s*(.*)$/);
    if (!directiveMatch) return null;

    const [, directive, args] = directiveMatch;
    let trimmedArgs = args.trim();

    switch (directive) {
      case 'chapter': {
        // Collect multi-line key-value pairs for @chapter
        const startIdx = lineIndex ?? this.currentLine - 1;
        const kvLines: string[] = [];
        let i = startIdx + 1;
        while (i < this.lines.length) {
          const nextLine = this.lines[i];
          if (/^\w+:\s*.+$/.test(nextLine.trim())) {
            kvLines.push(nextLine.trim());
            i++;
          } else if (nextLine.trim() === '' || nextLine.trim().startsWith('@') || nextLine.trim().startsWith('#') || nextLine.trim() === '---chapter---') {
            break;
          } else {
            break;
          }
        }
        if (kvLines.length > 0) {
          trimmedArgs = kvLines.join('\n');
        }
        return this.createToken(TokenType.DIRECTIVE_CHAPTER, trimmedArgs, line, {
          parsed: this.parseChapterDirective(trimmedArgs),
        });
      }

      case 'beat':
        return this.createToken(TokenType.DIRECTIVE_BEAT, trimmedArgs, line, {
          parsed: this.parseBeatDirective(trimmedArgs),
        });

      case 'fx':
        return this.createToken(TokenType.DIRECTIVE_FX, trimmedArgs, line, {
          parsed: this.parseFXDirective(trimmedArgs),
        });

      case 'transition':
        return this.createToken(TokenType.DIRECTIVE_TRANSITION, trimmedArgs, line, {
          parsed: this.parseTransitionDirective(trimmedArgs),
        });

      case 'divider':
        return this.createToken(TokenType.DIRECTIVE_DIVIDER, trimmedArgs, line, {
          parsed: this.parseDividerDirective(trimmedArgs),
        });

      case 'footnote':
        return this.createToken(TokenType.DIRECTIVE_FOOTNOTE, trimmedArgs, line, {
          parsed: this.parseFootnoteDirective(trimmedArgs),
        });

      default:
        return null;
    }
  }

  /**
   * Parse @chapter directive parameters
   */
  private parseChapterDirective(args: string): Partial<ChapterDirectiveData> {
    const data: Partial<ChapterDirectiveData> = {};
    const lines = args.split('\n');

    for (const line of lines) {
      const match = line.match(/^(\w+):\s*(.+)$/);
      if (match) {
        const [, key, value] = match;
        const trimmedValue = value.replace(/^["']|["']$/g, ''); // Remove quotes
        
        switch (key) {
          case 'id': data.id = trimmedValue; break;
          case 'title': data.title = trimmedValue; break;
          case 'scene': data.scene = trimmedValue; break;
          case 'mood': data.mood = trimmedValue; break;
          case 'transition_in': data.transition_in = trimmedValue; break;
          case 'transition_out': data.transition_out = trimmedValue; break;
          case 'ambient_audio': data.ambient_audio = trimmedValue; break;
          case 'ambient_volume': data.ambient_volume = parseFloat(trimmedValue); break;
        }
      }
    }

    return data;
  }

  /**
   * Parse @beat directive
   */
  private parseBeatDirective(args: string): { style: string; duration_ms?: number } {
    const parts = args.split(/\s+/);
    const style = parts[0];
    
    if (style === 'pause' && parts[1]) {
      const duration = this.parseDuration(parts[1]);
      return { style, duration_ms: duration };
    }

    return { style };
  }

  /**
   * Parse @fx directive
   */
  private parseFXDirective(args: string): { effect: string; params: Record<string, unknown> } {
    const parts = args.split(/\s+/);
    const effect = parts[0];
    const params: Record<string, unknown> = {};

    for (let i = 1; i < parts.length; i++) {
      const paramMatch = parts[i].match(/^(\w+):(.+)$/);
      if (paramMatch) {
        const [, key, value] = paramMatch;
        
        // Parse numeric values
        if (/^\d+$/.test(value)) {
          params[key] = parseInt(value, 10);
        } else if (/^\d+\.\d+$/.test(value)) {
          params[key] = parseFloat(value);
        } else if (value.endsWith('s') && /^\d+\.?\d*s$/.test(value)) {
          // Duration like "2s" -> milliseconds
          params[key] = parseFloat(value) * 1000;
        } else {
          params[key] = value;
        }
      }
    }

    return { effect, params };
  }

  /**
   * Parse @transition directive
   */
  private parseTransitionDirective(args: string): { type: string; duration_ms?: number } {
    const parts = args.split(/\s+/);
    const type = parts[0];
    let duration_ms: number | undefined;

    for (let i = 1; i < parts.length; i++) {
      const paramMatch = parts[i].match(/^duration:(.+)$/);
      if (paramMatch) {
        duration_ms = this.parseDuration(paramMatch[1]);
      }
    }

    return { type, duration_ms };
  }

  /**
   * Parse @divider directive
   */
  private parseDividerDirective(args: string): { style: string } {
    return { style: args.trim() || 'line' };
  }

  /**
   * Parse @footnote directive
   */
  private parseFootnoteDirective(args: string): { id: string; text: string } {
    const idMatch = args.match(/id:(\S+)/);
    const textMatch = args.match(/text:"([^"]+)"/);
    
    return {
      id: idMatch?.[1] || '',
      text: textMatch?.[1] || '',
    };
  }

  /**
   * Parse heading line
   */
  private parseHeading(line: string): Token {
    const match = line.match(/^(#{1,2})\s+(.+)$/);
    if (!match) {
      return this.createToken(TokenType.TEXT, line, line);
    }

    const [, hashes, text] = match;
    const level = hashes.length;

    return this.createToken(TokenType.HEADING, text, line, { level });
  }

  /**
   * Parse inline content (spans, emphasis, inline styles)
   */
  private parseInlineContent(line: string): Token[] {
    const tokens: Token[] = [];
    let remaining = line;
    let currentText = '';

    // Patterns for inline elements
    const patterns = [
      // [text]{.class} - Styled span
      { 
        regex: /^\[([^\]]+)\]\{\.([^}]+)\}/, 
        type: TokenType.INLINE_STYLE,
        process: (m: RegExpMatchArray) => ({ content: m[1], classes: m[2].split(/\s+/) })
      },
      // [^footnote_id] - Footnote reference
      { 
        regex: /^\[\^([^\]]+)\]/, 
        type: TokenType.FOOTNOTE_REF,
        process: (m: RegExpMatchArray) => ({ id: m[1] })
      },
      // *text* or _text_ - Emphasis
      { 
        regex: /^\*([^*]+)\*|^_([^_]+)_/, 
        type: TokenType.EMPHASIS,
        process: (m: RegExpMatchArray) => ({ content: m[1] || m[2] })
      },
      // **text** or __text__ - Strong
      { 
        regex: /^\*\*([^*]+)\*\*|^__([^_]+)__/, 
        type: TokenType.STRONG,
        process: (m: RegExpMatchArray) => ({ content: m[1] || m[2] })
      },
    ];

    while (remaining.length > 0) {
      let matched = false;

      for (const pattern of patterns) {
        const match = remaining.match(pattern.regex);
        if (match) {
          // Flush current text
          if (currentText) {
            tokens.push(this.createToken(TokenType.TEXT, currentText, currentText));
            currentText = '';
          }

          tokens.push(this.createToken(pattern.type, match[0], match[0], pattern.process(match)));
          remaining = remaining.slice(match[0].length);
          matched = true;
          break;
        }
      }

      if (!matched) {
        currentText += remaining[0];
        remaining = remaining.slice(1);
      }
    }

    // Flush remaining text
    if (currentText) {
      tokens.push(this.createToken(TokenType.TEXT, currentText, currentText));
    }

    return tokens;
  }

  /**
   * Parse duration string (e.g., "800ms", "2s") to milliseconds
   */
  private parseDuration(durationStr: string): number {
    const msMatch = durationStr.match(/^(\d+)ms$/);
    if (msMatch) return parseInt(msMatch[1], 10);

    const sMatch = durationStr.match(/^(\d+\.?\d*)s$/);
    if (sMatch) return parseFloat(sMatch[1]) * 1000;

    // Assume milliseconds if no unit
    return parseInt(durationStr, 10) || 0;
  }

  /**
   * Create a token
   */
  private createToken(
    type: TokenType, 
    value: string, 
    raw: string, 
    metadata?: Record<string, unknown>
  ): Token {
    return {
      type,
      value,
      raw,
      line: this.currentLine,
      column: this.currentColumn,
      metadata,
    };
  }
}
