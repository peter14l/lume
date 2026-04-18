import 'dart:math';
import 'dart:ui';

class Particle {
  double x;
  double y;
  double vx;
  double vy;
  double size;
  double opacity;
  double baseOpacity;
  double lifetime;
  double age;
  double rotation;
  double rotationSpeed;
  double driftPhase;
  double flickerPhase;
  Color color;
  Color? bloomColor;
  bool isDead;

  Particle({
    required this.x,
    required this.y,
    required this.vx,
    required this.vy,
    required this.size,
    required this.opacity,
    required this.baseOpacity,
    required this.lifetime,
    required this.color,
    this.bloomColor,
    this.rotation = 0,
    this.rotationSpeed = 0,
    this.driftPhase = 0,
    this.flickerPhase = 0,
  }) : age = 0, isDead = false;

  void update(double dt, Size canvasSize) {
    age += dt;
    
    if (age >= lifetime) {
      isDead = true;
      return;
    }

    x += vx * dt;
    y += vy * dt;
    rotation += rotationSpeed * dt;
    driftPhase += dt;
    flickerPhase += dt;

    final remainingRatio = 1.0 - (age / lifetime);
    
    if (remainingRatio < 0.1) {
      opacity = baseOpacity * (remainingRatio / 0.1);
    } else {
      opacity = baseOpacity;
    }

    if (x < -50 || x > canvasSize.width + 50 || 
        y < -50 || y > canvasSize.height + 50) {
      isDead = true;
    }
  }
}

class ParticleSpawnParams {
  final double minSize;
  final double maxSize;
  final double minOpacity;
  final double maxOpacity;
  final double minSpeed;
  final double maxSpeed;
  final double minLifetime;
  final double maxLifetime;
  final Color color;
  final Color? bloomColor;
  final double driftAmplitude;
  final double driftPeriod;
  final bool enableRotation;

  const ParticleSpawnParams({
    required this.minSize,
    required this.maxSize,
    required this.minOpacity,
    required this.maxOpacity,
    required this.minSpeed,
    required this.maxSpeed,
    required this.minLifetime,
    required this.maxLifetime,
    required this.color,
    this.bloomColor,
    this.driftAmplitude = 20,
    this.driftPeriod = 5,
    this.enableRotation = false,
  });
}

class FireflyParticle extends Particle {
  final double driftAmplitude;
  final double driftPeriod;
  final double flickerAmplitude;
  final double flickerPeriod;

  FireflyParticle({
    required super.x,
    required super.y,
    required super.vx,
    required super.vy,
    required super.size,
    required super.opacity,
    required super.baseOpacity,
    required super.lifetime,
    required super.color,
    super.bloomColor,
    required this.driftAmplitude,
    required this.driftPeriod,
    required this.flickerAmplitude,
    required this.flickerPeriod,
  });

  @override
  void update(double dt, Size canvasSize) {
    super.update(dt, canvasSize);
    
    final driftOffset = sin(driftPhase * 2 * pi / driftPeriod) * driftAmplitude;
    x += driftOffset * dt * 0.5;
    
    final flicker = sin(flickerPhase * 2 * pi / flickerPeriod) * flickerAmplitude;
    opacity = (baseOpacity + flicker).clamp(0.1, 1.0);
  }
}

class EmberParticle extends Particle {
  final double noiseOffsetX;
  final double noiseOffsetY;
  double noiseTime;
  final double turbulenceStrength;
  final double flickerSpeed;

  EmberParticle({
    required super.x,
    required super.y,
    required super.vx,
    required super.vy,
    required super.size,
    required super.opacity,
    required super.baseOpacity,
    required super.lifetime,
    required super.color,
    super.bloomColor,
    required this.noiseOffsetX,
    required this.noiseOffsetY,
    required this.turbulenceStrength,
    required this.flickerSpeed,
  }) : noiseTime = 0;

  @override
  void update(double dt, Size canvasSize) {
    age += dt;
    noiseTime += dt;
    
    if (age >= lifetime) {
      isDead = true;
      return;
    }

    final noiseX = _pseudoNoise(noiseOffsetX + noiseTime * 0.5) * turbulenceStrength;
    final noiseY = _pseudoNoise(noiseOffsetY + noiseTime * 0.5) * turbulenceStrength * 0.3;
    
    x += (vx + noiseX) * dt;
    y += (vy + noiseY) * dt;
    
    final rapidFlicker = _pseudoNoise(noiseTime * flickerSpeed) * 0.5 + 0.5;
    opacity = (baseOpacity * (0.3 + 0.7 * rapidFlicker)).clamp(0.2, 1.0);

    final remainingRatio = 1.0 - (age / lifetime);
    if (remainingRatio < 0.15) {
      size = size * remainingRatio / 0.15;
    }

    if (y < -50 || x < -50 || x > canvasSize.width + 50) {
      isDead = true;
    }
  }

  double _pseudoNoise(double t) {
    return sin(t * 12.9898 + noiseOffsetX) * 43758.5453 % 1 * 2 - 1;
  }
}

class SnowflakeParticle extends Particle {
  final double driftAmplitude;
  final double driftPeriod;

  SnowflakeParticle({
    required super.x,
    required super.y,
    required super.vx,
    required super.vy,
    required super.size,
    required super.opacity,
    required super.baseOpacity,
    required super.lifetime,
    required super.color,
    super.rotation,
    super.rotationSpeed,
    required this.driftAmplitude,
    required this.driftPeriod,
  });

  @override
  void update(double dt, Size canvasSize) {
    super.update(dt, canvasSize);
    
    final driftOffset = sin(driftPhase * 2 * pi / driftPeriod) * driftAmplitude;
    x += driftOffset * dt * 0.3;
    
    if (y > canvasSize.height + 20) {
      isDead = true;
    }
  }
}
