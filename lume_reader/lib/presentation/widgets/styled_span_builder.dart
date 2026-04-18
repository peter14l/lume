import 'package:flutter/material.dart';
import '../../domain/entities/content_block.dart';
import '../../domain/entities/scene_config.dart';

class StyledSpanBuilder {
  final SceneConfig config;
  final bool highContrast;
  final VoidCallback? onRedactedTap;

  const StyledSpanBuilder({
    required this.config,
    this.highContrast = false,
    this.onRedactedTap,
  });

  List<InlineSpan> buildSpans(List<InlineSpanData> spans) {
    return spans.map((spanData) => _buildSpan(spanData)).toList();
  }

  InlineSpan _buildSpan(InlineSpanData spanData) {
    final text = spanData.text;
    final style = spanData.style;

    if (style.isRedacted) {
      return _buildRedactedSpan(text);
    }

    if (style.isGlow) {
      return _buildGlowSpan(text);
    }

    if (style.isWhisper) {
      return _buildWhisperSpan(text);
    }

    return _buildDefaultSpan(text);
  }

  TextSpan _buildDefaultSpan(String text) {
    return TextSpan(
      text: text,
      style: TextStyle(
        fontSize: 17,
        height: 1.9,
        color: config.textColor,
        fontFamily: 'Lora',
      ),
    );
  }

  TextSpan _buildGlowSpan(String text) {
    final baseStyle = TextStyle(
      fontSize: 17,
      height: 1.9,
      color: config.accentColor,
      fontFamily: 'Lora',
      fontWeight: FontWeight.w500,
    );

    if (highContrast) {
      return TextSpan(
        text: text,
        style: baseStyle.copyWith(
          shadows: [],
          color: config.accentColor.withOpacity(1.0),
        ),
      );
    }

    return TextSpan(
      text: text,
      style: baseStyle.copyWith(
        shadows: [
          Shadow(
            color: config.glowColor,
            blurRadius: 12,
            offset: const Offset(0, 0),
          ),
          Shadow(
            color: config.glowColor.withOpacity(0.5),
            blurRadius: 24,
            offset: const Offset(0, 0),
          ),
        ],
      ),
    );
  }

  TextSpan _buildWhisperSpan(String text) {
    final opacity = highContrast ? 1.0 : 0.6;

    return TextSpan(
      text: text,
      style: TextStyle(
        fontSize: 17,
        height: 1.9,
        color: config.mutedTextColor.withOpacity(opacity),
        fontFamily: 'Lora',
        fontStyle: FontStyle.italic,
      ),
    );
  }

  WidgetSpan _buildRedactedSpan(String text) {
    return WidgetSpan(
      alignment: PlaceholderAlignment.baseline,
      baseline: TextBaseline.alphabetic,
      child: _RedactedText(
        text: text,
        config: config,
        highContrast: highContrast,
        onTap: onRedactedTap,
      ),
    );
  }
}

class _RedactedText extends StatefulWidget {
  final String text;
  final SceneConfig config;
  final bool highContrast;
  final VoidCallback? onTap;

  const _RedactedText({
    required this.text,
    required this.config,
    required this.highContrast,
    this.onTap,
  });

  @override
  State<_RedactedText> createState() => _RedactedTextState();
}

class _RedactedTextState extends State<_RedactedText>
    with SingleTickerProviderStateMixin {
  bool _isRevealed = false;
  late AnimationController _controller;
  late Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: const Duration(milliseconds: 400),
      vsync: this,
    );
    _fadeAnimation = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeOutCubic,
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _handleTap() {
    setState(() {
      _isRevealed = !_isRevealed;
      if (_isRevealed) {
        _controller.forward();
        widget.onTap?.call();
      } else {
        _controller.reverse();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: _handleTap,
      child: AnimatedBuilder(
        animation: _fadeAnimation,
        builder: (context, child) {
          return Stack(
            children: [
              _buildRevealedText(),
              _buildRedactionOverlay(),
            ],
          );
        },
      ),
    );
  }

  Widget _buildRevealedText() {
    return Opacity(
      opacity: _fadeAnimation.value,
      child: Text(
        widget.text,
        style: TextStyle(
          fontSize: 17,
          height: 1.9,
          color: widget.config.textColor,
          fontFamily: 'Lora',
          decoration: TextDecoration.underline,
          decorationColor: widget.config.accentColor.withOpacity(0.3),
          decorationStyle: TextDecorationStyle.dotted,
        ),
      ),
    );
  }

  Widget _buildRedactionOverlay() {
    final redactionOpacity = 1.0 - _fadeAnimation.value;
    
    if (redactionOpacity <= 0) {
      return const SizedBox.shrink();
    }

    final baseColor = widget.highContrast
        ? widget.config.mutedTextColor
        : widget.config.textColor.withOpacity(0.3);

    return Opacity(
      opacity: redactionOpacity,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
        decoration: BoxDecoration(
          color: baseColor,
          borderRadius: BorderRadius.circular(2),
        ),
        child: Text(
          _generateRedactionBars(widget.text.length),
          style: TextStyle(
            fontSize: 17,
            height: 1.9,
            color: widget.config.textColor.withOpacity(0.1),
            fontFamily: 'Lora',
            letterSpacing: -1,
          ),
        ),
      ),
    );
  }

  String _generateRedactionBars(int length) {
    return '█' * (length.clamp(3, 12));
  }
}
