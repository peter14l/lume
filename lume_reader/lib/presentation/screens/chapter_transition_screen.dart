import 'package:flutter/material.dart';
import 'dart:math' as math;
import '../../domain/entities/scene_config.dart';

enum TransitionType {
  waveWash,
  dissolve,
  fade,
}

class ChapterTransitionScreen extends StatefulWidget {
  final String chapterTitle;
  final String? subtitle;
  final SceneConfig fromConfig;
  final SceneConfig toConfig;
  final TransitionType transitionType;
  final VoidCallback onComplete;
  final Duration duration;

  const ChapterTransitionScreen({
    super.key,
    required this.chapterTitle,
    this.subtitle,
    required this.fromConfig,
    required this.toConfig,
    this.transitionType = TransitionType.waveWash,
    required this.onComplete,
    this.duration = const Duration(milliseconds: 2000),
  });

  @override
  State<ChapterTransitionScreen> createState() => _ChapterTransitionScreenState();
}

class _ChapterTransitionScreenState extends State<ChapterTransitionScreen>
    with TickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: widget.duration,
    );

    _animation = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.7, curve: Curves.easeInOutCubic),
    );

    _controller.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        Future.delayed(const Duration(milliseconds: 300), () {
          widget.onComplete();
        });
      }
    });

    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        _buildTransitionEffect(),
        _buildChapterContent(),
      ],
    );
  }

  Widget _buildTransitionEffect() {
    return AnimatedBuilder(
      animation: _animation,
      builder: (context, child) {
        final progress = _animation.value;

        return switch (widget.transitionType) {
          TransitionType.waveWash => _WaveWashTransition(
              progress: progress,
              fromConfig: widget.fromConfig,
              toConfig: widget.toConfig,
            ),
          TransitionType.dissolve => _DissolveTransition(
              progress: progress,
              fromConfig: widget.fromConfig,
              toConfig: widget.toConfig,
            ),
          TransitionType.fade => _FadeTransition(
              progress: progress,
              fromConfig: widget.fromConfig,
              toConfig: widget.toConfig,
            ),
        };
      },
    );
  }

  Widget _buildChapterContent() {
    return Center(
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, child) {
          final textProgress = math.max(0.0, (_controller.value - 0.5) * 2);
          final textOpacity = textProgress.clamp(0.0, 1.0);
          final translateY = (1.0 - textProgress) * 40;

          return Opacity(
            opacity: textOpacity,
            child: Transform.translate(
              offset: Offset(0, translateY),
              child: child,
            ),
          );
        },
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              widget.chapterTitle,
              style: TextStyle(
                fontSize: 48,
                fontWeight: FontWeight.w300,
                color: widget.toConfig.textColor,
                fontFamily: 'Playfair Display',
                letterSpacing: 4,
              ),
            ),
            if (widget.subtitle != null) ...[
              const SizedBox(height: 16),
              Text(
                widget.subtitle!,
                style: TextStyle(
                  fontSize: 18,
                  color: widget.toConfig.mutedTextColor,
                  fontFamily: 'Lora',
                  fontStyle: FontStyle.italic,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _WaveWashTransition extends StatelessWidget {
  final double progress;
  final SceneConfig fromConfig;
  final SceneConfig toConfig;

  const _WaveWashTransition({
    required this.progress,
    required this.fromConfig,
    required this.toConfig,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      painter: _WaveWashPainter(
        progress: progress,
        fromColor: fromConfig.vignetteColor,
        toColor: toConfig.vignetteColor,
        fromGradient: fromConfig.bgGradient,
        toGradient: toConfig.bgGradient,
      ),
      size: MediaQuery.of(context).size,
    );
  }
}

class _WaveWashPainter extends CustomPainter {
  final double progress;
  final Color fromColor;
  final Color toColor;
  final Gradient fromGradient;
  final Gradient toGradient;

  _WaveWashPainter({
    required this.progress,
    required this.fromColor,
    required this.toColor,
    required this.fromGradient,
    required this.toGradient,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;

    canvas.drawRect(
      rect,
      Paint()..shader = fromGradient.createShader(rect),
    );

    final path = Path();
    final waveHeight = size.height * 0.15;
    final waveY = size.height * (0.3 + progress * 0.7);

    path.moveTo(0, waveY - waveHeight);

    for (double x = 0; x <= size.width; x += 10) {
      final phase = (x / size.width) * math.pi * 4;
      final y = waveY + math.sin(phase + progress * math.pi * 2) * waveHeight;
      path.lineTo(x, y);
    }

    path.lineTo(size.width, size.height);
    path.lineTo(0, size.height);
    path.close();

    final paint = Paint()
      ..shader = toGradient.createShader(rect)
      ..style = PaintingStyle.fill;

    canvas.drawPath(path, paint);

    final overlayOpacity = progress * 0.5;
    canvas.drawRect(
      rect,
      Paint()..color = toColor.withOpacity(overlayOpacity),
    );
  }

  @override
  bool shouldRepaint(covariant _WaveWashPainter oldDelegate) {
    return oldDelegate.progress != progress;
  }
}

class _DissolveTransition extends StatelessWidget {
  final double progress;
  final SceneConfig fromConfig;
  final SceneConfig toConfig;

  const _DissolveTransition({
    required this.progress,
    required this.fromConfig,
    required this.toConfig,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      painter: _DissolvePainter(
        progress: progress,
        fromColor: fromConfig.vignetteColor,
        toColor: toConfig.vignetteColor,
        fromGradient: fromConfig.bgGradient,
        toGradient: toConfig.bgGradient,
      ),
      size: MediaQuery.of(context).size,
    );
  }
}

class _DissolvePainter extends CustomPainter {
  final double progress;
  final Color fromColor;
  final Color toColor;
  final Gradient fromGradient;
  final Gradient toGradient;

  _DissolvePainter({
    required this.progress,
    required this.fromColor,
    required this.toColor,
    required this.fromGradient,
    required this.toGradient,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;

    final fromPaint = Paint()
      ..shader = fromGradient.createShader(rect)
      ..color = Colors.white.withOpacity(1.0 - progress);

    canvas.saveLayer(rect, fromPaint);
    canvas.drawRect(rect, Paint()..shader = fromGradient.createShader(rect));

    final random = math.Random(42);
    final cellSize = 20.0;
    final cols = (size.width / cellSize).ceil();
    final rows = (size.height / cellSize).ceil();

    for (int row = 0; row < rows; row++) {
      for (int col = 0; col < cols; col++) {
        final noise = random.nextDouble();
        final threshold = progress * 1.5 - 0.25;

        if (noise < threshold) {
          final x = col * cellSize;
          final y = row * cellSize;
          final cellRect = Rect.fromLTWH(x, y, cellSize, cellSize);

          canvas.drawRect(
            cellRect,
            Paint()
              ..color = toColor
              ..style = PaintingStyle.fill,
          );
        }
      }
    }

    canvas.restore();

    final toOpacity = math.max(0.0, (progress - 0.3) / 0.7);
    if (toOpacity > 0) {
      canvas.drawRect(
        rect,
        Paint()
          ..shader = toGradient.createShader(rect)
          ..color = Colors.white.withOpacity(toOpacity),
      );
    }
  }

  @override
  bool shouldRepaint(covariant _DissolvePainter oldDelegate) {
    return oldDelegate.progress != progress;
  }
}

class _FadeTransition extends StatelessWidget {
  final double progress;
  final SceneConfig fromConfig;
  final SceneConfig toConfig;

  const _FadeTransition({
    required this.progress,
    required this.fromConfig,
    required this.toConfig,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        Container(
          decoration: BoxDecoration(gradient: fromConfig.bgGradient),
        ),
        Opacity(
          opacity: progress,
          child: Container(
            decoration: BoxDecoration(gradient: toConfig.bgGradient),
          ),
        ),
      ],
    );
  }
}
