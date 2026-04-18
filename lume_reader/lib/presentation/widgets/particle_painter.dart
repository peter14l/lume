import 'dart:math';
import 'dart:ui';
import 'package:flutter/material.dart';
import '../../domain/entities/particle.dart';
import '../../domain/entities/scene_config.dart';

class ParticlePainter extends CustomPainter {
  final List<Particle> particles;
  final ParticleType particleType;
  final Color? accentColor;

  ParticlePainter({
    required this.particles,
    required this.particleType,
    this.accentColor,
  }) : super(repaint: null);

  @override
  void paint(Canvas canvas, Size size) {
    final stopwatch = Stopwatch()..start();

    for (final particle in particles) {
      _paintParticle(canvas, particle);
    }

    stopwatch.stop();
    // Performance monitoring: warn if paint takes >4ms
    if (stopwatch.elapsedMicroseconds > 4000) {
      debugPrint('Particle paint took ${stopwatch.elapsedMicroseconds}μs (target: <4000μs)');
    }
  }

  void _paintParticle(Canvas canvas, Particle particle) {
    final paint = Paint()
      ..color = particle.color.withOpacity(particle.opacity)
      ..style = PaintingStyle.fill;

    switch (particleType) {
      case ParticleType.firefly:
        _paintFirefly(canvas, particle, paint);
        break;
      case ParticleType.seaDrift:
        _paintSeaDrift(canvas, particle, paint);
        break;
      case ParticleType.ember:
        _paintEmber(canvas, particle, paint);
        break;
      case ParticleType.snowflake:
        _paintSnowflake(canvas, particle, paint);
        break;
      case ParticleType.voidDust:
        _paintVoidDust(canvas, particle, paint);
        break;
      case ParticleType.sand:
        _paintSand(canvas, particle, paint);
        break;
      case ParticleType.rain:
        _paintRain(canvas, particle, paint);
        break;
      case ParticleType.lightMote:
        _paintLightMote(canvas, particle, paint);
        break;
    }
  }

  void _paintFirefly(Canvas canvas, Particle particle, Paint paint) {
    if (particle.bloomColor != null) {
      final bloomPaint = Paint()
        ..color = particle.bloomColor!.withOpacity(particle.opacity * 0.3)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3);
      canvas.drawCircle(
        Offset(particle.x, particle.y),
        particle.size * 2,
        bloomPaint,
      );
    }

    canvas.drawCircle(
      Offset(particle.x, particle.y),
      particle.size,
      paint,
    );
  }

  void _paintSeaDrift(Canvas canvas, Particle particle, Paint paint) {
    if (particle.bloomColor != null) {
      final bloomPaint = Paint()
        ..color = particle.bloomColor!.withOpacity(particle.opacity * 0.25)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 4);
      canvas.drawOval(
        Rect.fromCenter(
          center: Offset(particle.x, particle.y),
          width: particle.size * 3,
          height: particle.size,
        ),
        bloomPaint,
      );
    }

    canvas.drawOval(
      Rect.fromCenter(
        center: Offset(particle.x, particle.y),
        width: particle.size * 3,
        height: particle.size,
      ),
      paint,
    );
  }

  void _paintEmber(Canvas canvas, Particle particle, Paint paint) {
    final trailPaint = Paint()
      ..shader = LinearGradient(
        begin: const Alignment(0, 1),
        end: const Alignment(0, -1),
        colors: [
          const Color(0xFFff4500).withOpacity(particle.opacity),
          const Color(0xFFff8c2a).withOpacity(particle.opacity * 0.5),
          Colors.transparent,
        ],
      ).createShader(Rect.fromLTWH(
        particle.x - particle.size,
        particle.y - particle.size * 4,
        particle.size * 2,
        particle.size * 4,
      ))
      ..style = PaintingStyle.fill;

    canvas.drawRect(
      Rect.fromLTWH(
        particle.x - particle.size * 0.5,
        particle.y - particle.size * 3,
        particle.size,
        particle.size * 3,
      ),
      trailPaint,
    );

    if (particle.bloomColor != null) {
      final bloomPaint = Paint()
        ..color = particle.bloomColor!.withOpacity(particle.opacity * 0.4)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2);
      canvas.drawCircle(
        Offset(particle.x, particle.y),
        particle.size * 1.5,
        bloomPaint,
      );
    }

    canvas.drawCircle(
      Offset(particle.x, particle.y),
      particle.size,
      paint..color = const Color(0xFFff8c2a).withOpacity(particle.opacity),
    );
  }

  void _paintSnowflake(Canvas canvas, Particle particle, Paint paint) {
    if (particle.size > 3.5 && particle.rotation != 0) {
      canvas.save();
      canvas.translate(particle.x, particle.y);
      canvas.rotate(particle.rotation);

      for (int i = 0; i < 6; i++) {
        canvas.rotate(pi / 3);
        canvas.drawLine(
          Offset(0, -particle.size),
          Offset(0, particle.size),
          paint..strokeWidth = 0.5,
        );
      }

      canvas.restore();
    } else {
      canvas.drawCircle(
        Offset(particle.x, particle.y),
        particle.size * 0.5,
        paint,
      );
    }
  }

  void _paintVoidDust(Canvas canvas, Particle particle, Paint paint) {
    final blurPaint = Paint()
      ..color = particle.color.withOpacity(particle.opacity * 0.6)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 1.5);

    canvas.drawCircle(
      Offset(particle.x, particle.y),
      particle.size,
      blurPaint,
    );
  }

  void _paintSand(Canvas canvas, Particle particle, Paint paint) {
    canvas.drawOval(
      Rect.fromCenter(
        center: Offset(particle.x, particle.y),
        width: particle.size * 5,
        height: particle.size,
      ),
      paint,
    );
  }

  void _paintRain(Canvas canvas, Particle particle, Paint paint) {
    final path = Path()
      ..moveTo(particle.x, particle.y)
      ..lineTo(
        particle.x - 2 + particle.vx * 0.05,
        particle.y - particle.size,
      );

    canvas.drawPath(
      path,
      paint
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..strokeCap = StrokeCap.round,
    );
  }

  void _paintLightMote(Canvas canvas, Particle particle, Paint paint) {
    if (particle.bloomColor != null) {
      final bloomPaint = Paint()
        ..color = particle.bloomColor!.withOpacity(particle.opacity * 0.3)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10);
      canvas.drawCircle(
        Offset(particle.x, particle.y),
        particle.size * 4,
        bloomPaint,
      );
    }

    canvas.drawCircle(
      Offset(particle.x, particle.y),
      particle.size,
      paint,
    );
  }

  @override
  bool shouldRepaint(covariant ParticlePainter oldDelegate) {
    return oldDelegate.particles.length != particles.length ||
           oldDelegate.particleType != particleType;
  }
}
