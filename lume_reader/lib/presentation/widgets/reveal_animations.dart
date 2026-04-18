import 'package:flutter/material.dart';
import 'dart:math' as math;

enum RevealType {
  paragraph,
  letterCascade,
  fade,
  none,
}

class RevealAnimations {
  static Widget wrapParagraph({
    required Widget child,
    required Animation<double> animation,
    RevealType type = RevealType.paragraph,
  }) {
    switch (type) {
      case RevealType.paragraph:
        return _ParagraphReveal(
          animation: animation,
          child: child,
        );
      case RevealType.letterCascade:
        return child;
      case RevealType.fade:
        return FadeTransition(
          opacity: animation,
          child: child,
        );
      case RevealType.none:
        return child;
    }
  }

  static Widget wrapLetterCascade({
    required String text,
    required InlineSpan span,
    required Animation<double> animation,
    required TextStyle baseStyle,
  }) {
    return _LetterCascade(
      text: text,
      baseSpan: span,
      animation: animation,
      baseStyle: baseStyle,
    );
  }

  static AnimationController createController(TickerProvider vsync, {RevealType type = RevealType.paragraph}) {
    final duration = switch (type) {
      RevealType.paragraph => const Duration(milliseconds: 600),
      RevealType.letterCascade => const Duration(milliseconds: 1200),
      RevealType.fade => const Duration(milliseconds: 400),
      RevealType.none => Duration.zero,
    };

    return AnimationController(
      vsync: vsync,
      duration: duration,
    );
  }
}

class _ParagraphReveal extends StatelessWidget {
  final Animation<double> animation;
  final Widget child;

  const _ParagraphReveal({
    required this.animation,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, child) {
        final value = animation.value;
        
        final translateY = (1.0 - value) * 30;
        final opacity = math.pow(value, 2).toDouble().clamp(0.0, 1.0);

        return Opacity(
          opacity: opacity,
          child: Transform.translate(
            offset: Offset(0, translateY),
            child: child,
          ),
        );
      },
      child: child,
    );
  }
}

class _LetterCascade extends StatelessWidget {
  final String text;
  final InlineSpan baseSpan;
  final Animation<double> animation;
  final TextStyle baseStyle;

  const _LetterCascade({
    required this.text,
    required this.baseSpan,
    required this.animation,
    required this.baseStyle,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, child) {
        final progress = animation.value;
        final visibleCount = (progress * text.length).ceil().clamp(0, text.length);

        return RichText(
          text: TextSpan(
            children: [
              TextSpan(
                text: text.substring(0, visibleCount),
                style: baseStyle,
              ),
              if (visibleCount < text.length)
                TextSpan(
                  text: text.substring(visibleCount),
                  style: baseStyle.copyWith(
                    color: baseStyle.color?.withOpacity(0.0),
                    shadows: [],
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class LazyRevealController extends ChangeNotifier {
  final Map<String, AnimationController> _controllers = {};
  final Map<String, bool> _revealed = {};
  final TickerProvider _vsync;
  final RevealType _defaultRevealType;

  LazyRevealController({
    required TickerProvider vsync,
    RevealType defaultRevealType = RevealType.paragraph,
  })  : _vsync = vsync,
        _defaultRevealType = defaultRevealType;

  Animation<double>? getAnimation(String blockId) {
    return _controllers[blockId]?.view;
  }

  bool isRevealed(String blockId) => _revealed[blockId] ?? false;

  void prepareBlock(String blockId, {RevealType? type}) {
    if (_controllers.containsKey(blockId)) return;

    final controller = RevealAnimations.createController(
      _vsync,
      type: type ?? _defaultRevealType,
    );
    
    _controllers[blockId] = controller;
    _revealed[blockId] = false;
    
    controller.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        _revealed[blockId] = true;
      }
    });
  }

  void revealBlock(String blockId) {
    final controller = _controllers[blockId];
    if (controller == null) return;

    if (controller.status != AnimationStatus.completed && 
        controller.status != AnimationStatus.forward) {
      controller.forward();
    }
  }

  void hideBlock(String blockId) {
    final controller = _controllers[blockId];
    if (controller == null) return;

    if (controller.status != AnimationStatus.dismissed &&
        controller.status != AnimationStatus.reverse) {
      controller.reverse();
      _revealed[blockId] = false;
    }
  }

  void resetBlock(String blockId) {
    final controller = _controllers[blockId];
    if (controller == null) return;

    controller.reset();
    _revealed[blockId] = false;
  }

  void disposeBlock(String blockId) {
    _controllers[blockId]?.dispose();
    _controllers.remove(blockId);
    _revealed.remove(blockId);
  }

  @override
  void dispose() {
    for (final controller in _controllers.values) {
      controller.dispose();
    }
    _controllers.clear();
    _revealed.clear();
    super.dispose();
  }
}
