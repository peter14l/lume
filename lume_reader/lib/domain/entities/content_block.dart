import 'package:flutter/material.dart';
import 'scene_config.dart';

enum BlockType {
  prose,
  fx,
  beat,
  chapter,
}

class InlineStyle {
  final String? clazz;
  final String? id;
  final Map<String, String> attributes;

  const InlineStyle({
    this.clazz,
    this.id,
    this.attributes = const {},
  });

  bool get isGlow => clazz == 'glow';
  bool get isWhisper => clazz == 'whisper';
  bool get isRedacted => clazz == 'redacted';
}

class InlineSpanData {
  final String text;
  final InlineStyle style;

  const InlineSpanData({
    required this.text,
    this.style = const InlineStyle(),
  });
}

abstract class ContentBlock {
  final String id;
  final BlockType type;

  const ContentBlock({
    required this.id,
    required this.type,
  });
}

class ProseBlock extends ContentBlock {
  final List<InlineSpanData> spans;
  final String? paragraphId;

  const ProseBlock({
    required super.id,
    required this.spans,
    this.paragraphId,
  }) : super(type: BlockType.prose);
}

enum FxTrigger {
  rumble,
  flash,
  dim,
  shake,
  pulse,
}

class FxBlock extends ContentBlock {
  final FxTrigger trigger;
  final double intensity;
  final Color? color;
  final String? targetElement;

  const FxBlock({
    required super.id,
    required this.trigger,
    this.intensity = 1.0,
    this.color,
    this.targetElement,
  }) : super(type: BlockType.fx);
}

class BeatBlock extends ContentBlock {
  final BeatType beatType;
  final Duration? duration;

  const BeatBlock({
    required super.id,
    required this.beatType,
    this.duration,
  }) : super(type: BlockType.beat);
}

class ChapterBlock extends ContentBlock {
  final String title;
  final String? subtitle;
  final AtmosphereType? atmosphere;

  const ChapterBlock({
    required super.id,
    required this.title,
    this.subtitle,
    this.atmosphere,
  }) : super(type: BlockType.chapter);
}
