/**
 * Lume Chapter Schema
 * Defines the structure of chapter_XX.json files
 * Based on Block and Span architecture
 */

// Top-level Chapter structure
export interface Chapter {
  id: string;
  title: string;
  scene: string;
  mood: string;
  transition_in: string;
  transition_out: string;
  ambient_audio: string | null;
  ambient_volume: number;
  blocks: Block[];
}

// Block Types
export type Block =
  | HeadingBlock
  | ParagraphBlock
  | BeatBlock
  | FXBlock
  | DividerBlock
  | ImageBlock
  | FootnoteRefBlock;

// Base Block interface
export interface BaseBlock {
  type: string;
}

export interface HeadingBlock extends BaseBlock {
  type: 'heading';
  level: 1 | 2;
  text: string;
  reveal: TextRevealType;
}

export interface ParagraphBlock extends BaseBlock {
  type: 'paragraph';
  spans: Span[];
  reveal: TextRevealType;
}

export interface BeatBlock extends BaseBlock {
  type: 'beat';
  style: BeatStyle;
  duration_ms?: number;
}

export type BeatStyle = 'pause' | 'breathe' | 'heartbeat';

export interface FXBlock extends BaseBlock {
  type: 'fx';
  effect: string;
  params: FXParams;
}

export interface FXParams {
  intensity?: 'light' | 'medium' | 'heavy' | number;
  duration_ms?: number;
  duration?: string;  // e.g., "2s"
  color?: string;
  direction?: 'left' | 'right';
  density?: number;
  opacity?: number;
  scale?: number;
  origin?: string;
  radius?: number;
}

export interface DividerBlock extends BaseBlock {
  type: 'divider';
  style: DividerStyle;
}

export type DividerStyle = 
  | 'line' | 'ripple' | 'spark' | 'ember' | 'snowflake' | 'wave' | 'ink' | 'none';

export interface ImageBlock extends BaseBlock {
  type: 'image';
  src: string;
  alt?: string;
  caption?: string;
}

export interface FootnoteRefBlock extends BaseBlock {
  type: 'footnote_ref';
  id: string;
}

// Text Reveal Types
export type TextRevealType = 
  | 'default' | 'letter_cascade' | 'word_drift' | 'typewriter';

// Span Types
export type Span =
  | TextSpan
  | StyledSpan
  | EmSpan
  | StrongSpan
  | FootnoteSpan;

export interface BaseSpan {
  type: string;
}

export interface TextSpan extends BaseSpan {
  type: 'text';
  content: string;
}

export interface StyledSpan extends BaseSpan {
  type: 'styled';
  content: string;
  classes: string[];
}

export interface EmSpan extends BaseSpan {
  type: 'em';
  content: string;
}

export interface StrongSpan extends BaseSpan {
  type: 'strong';
  content: string;
}

export interface FootnoteSpan extends BaseSpan {
  type: 'footnote';
  id: string;
}

// Valid inline style classes
export type InlineStyleClass =
  | 'glow'
  | 'whisper'
  | 'emphasis'
  | 'heavy'
  | 'redacted'
  | 'fade-in'
  | 'echo';

// FX Effect types
export type FXEffect =
  | 'rumble'
  | 'flash'
  | 'wind'
  | 'rain'
  | 'fog'
  | 'vignette'
  | 'pulse'
  | 'ripple'
  | 'shockwave'
  | 'dim'
  | 'text_reveal';
