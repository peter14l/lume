import 'package:flutter/material.dart';

enum AtmosphereType {
  forest,
  ocean,
  fire,
  snow,
  void_,
  desert,
  city,
  dawn,
}

enum ParticleType {
  firefly,
  seaDrift,
  ember,
  snowflake,
  voidDust,
  sand,
  rain,
  lightMote,
}

enum BeatType {
  pause,
  breathe,
  heartbeat,
}

class AmbientMotionParams {
  final double amplitude;
  final Duration period;
  final MotionType type;

  const AmbientMotionParams({
    required this.amplitude,
    required this.period,
    this.type = MotionType.sine,
  });
}

enum MotionType {
  sine,
  cosine,
  noise,
  brownian,
}

class SceneConfig {
  final AtmosphereType type;
  final String label;
  final Gradient bgGradient;
  final Color accentColor;
  final Color textColor;
  final Color mutedTextColor;
  final Color glowColor;
  final ParticleType particleType;
  final AmbientMotionParams ambientMotionParams;
  final double vignetteIntensity;
  final Color vignetteColor;

  const SceneConfig({
    required this.type,
    required this.label,
    required this.bgGradient,
    required this.accentColor,
    required this.textColor,
    required this.mutedTextColor,
    required this.glowColor,
    required this.particleType,
    required this.ambientMotionParams,
    required this.vignetteIntensity,
    required this.vignetteColor,
  });

  static final Map<AtmosphereType, SceneConfig> _registry = {
    AtmosphereType.forest: SceneConfig(
      type: AtmosphereType.forest,
      label: 'Forest',
      bgGradient: const RadialGradient(
        center: Alignment.bottomLeft,
        radius: 1.2,
        colors: [
          Color(0xFF030d05),
          Color(0xFF071a0b),
        ],
      ),
      accentColor: const Color(0xFF6eff8c),
      textColor: const Color(0xFFe8f0ea),
      mutedTextColor: const Color(0xB8e8f0ea),
      glowColor: const Color(0x594aff6a),
      particleType: ParticleType.firefly,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 2.0,
        period: Duration(seconds: 8),
        type: MotionType.sine,
      ),
      vignetteIntensity: 0.6,
      vignetteColor: const Color(0x99030d05),
    ),
    AtmosphereType.ocean: SceneConfig(
      type: AtmosphereType.ocean,
      label: 'Ocean',
      bgGradient: const RadialGradient(
        center: Alignment.topRight,
        radius: 1.2,
        colors: [
          Color(0xFF010820),
          Color(0xFF00050f),
        ],
      ),
      accentColor: const Color(0xFF5bc8ff),
      textColor: const Color(0xFFdeeef8),
      mutedTextColor: const Color(0xB2deeef8),
      glowColor: const Color(0x4D4ac8ff),
      particleType: ParticleType.seaDrift,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 3.0,
        period: Duration(seconds: 12),
        type: MotionType.cosine,
      ),
      vignetteIntensity: 0.65,
      vignetteColor: const Color(0xA6010820),
    ),
    AtmosphereType.fire: SceneConfig(
      type: AtmosphereType.fire,
      label: 'Fire',
      bgGradient: const RadialGradient(
        center: Alignment.bottomCenter,
        radius: 1.2,
        colors: [
          Color(0xFF140301),
          Color(0xFF0a0100),
        ],
      ),
      accentColor: const Color(0xFFffab5e),
      textColor: const Color(0xFFf5e6d8),
      mutedTextColor: const Color(0xB8f5e6d8),
      glowColor: const Color(0x73ff8c2a),
      particleType: ParticleType.ember,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 2.5,
        period: Duration(seconds: 3),
        type: MotionType.noise,
      ),
      vignetteIntensity: 0.7,
      vignetteColor: const Color(0xB3140301),
    ),
    AtmosphereType.snow: SceneConfig(
      type: AtmosphereType.snow,
      label: 'Snow',
      bgGradient: const RadialGradient(
        center: Alignment.topCenter,
        radius: 1.2,
        colors: [
          Color(0xFF080e18),
          Color(0xFF04070f),
        ],
      ),
      accentColor: const Color(0xFFd8eeff),
      textColor: const Color(0xFFe8eef4),
      mutedTextColor: const Color(0xADe8eef4),
      glowColor: const Color(0x59c8e8ff),
      particleType: ParticleType.snowflake,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 2.0,
        period: Duration(seconds: 6),
        type: MotionType.sine,
      ),
      vignetteIntensity: 0.6,
      vignetteColor: const Color(0x99080e18),
    ),
    AtmosphereType.void_: SceneConfig(
      type: AtmosphereType.void_,
      label: 'Void',
      bgGradient: const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [
          Color(0xFF000000),
          Color(0xFF07020f),
        ],
      ),
      accentColor: const Color(0xFFc8a8ff),
      textColor: const Color(0xFFede8f8),
      mutedTextColor: const Color(0xA6ede8f8),
      glowColor: const Color(0x66b89fff),
      particleType: ParticleType.voidDust,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 1.5,
        period: Duration(seconds: 20),
        type: MotionType.brownian,
      ),
      vignetteIntensity: 0.75,
      vignetteColor: const Color(0xBF000000),
    ),
    AtmosphereType.desert: SceneConfig(
      type: AtmosphereType.desert,
      label: 'Desert',
      bgGradient: const RadialGradient(
        center: Alignment.topCenter,
        radius: 1.2,
        colors: [
          Color(0xFF1a0e02),
          Color(0xFF0f0800),
        ],
      ),
      accentColor: const Color(0xFFe8bc6a),
      textColor: const Color(0xFFf0e8d8),
      mutedTextColor: const Color(0xB3f0e8d8),
      glowColor: const Color(0x59d4a85a),
      particleType: ParticleType.sand,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 4.0,
        period: Duration(seconds: 10),
        type: MotionType.noise,
      ),
      vignetteIntensity: 0.65,
      vignetteColor: const Color(0xA61a0e02),
    ),
    AtmosphereType.city: SceneConfig(
      type: AtmosphereType.city,
      label: 'City',
      bgGradient: const RadialGradient(
        center: Alignment.center,
        radius: 1.2,
        colors: [
          Color(0xFF080810),
          Color(0xFF040408),
        ],
      ),
      accentColor: const Color(0xFFff6090),
      textColor: const Color(0xFFf0e8f8),
      mutedTextColor: const Color(0xADf0e8f8),
      glowColor: const Color(0x59ff6090),
      particleType: ParticleType.rain,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 1.0,
        period: Duration(seconds: 4),
        type: MotionType.sine,
      ),
      vignetteIntensity: 0.7,
      vignetteColor: const Color(0xB3080810),
    ),
    AtmosphereType.dawn: SceneConfig(
      type: AtmosphereType.dawn,
      label: 'Dawn',
      bgGradient: const RadialGradient(
        center: Alignment.bottomCenter,
        radius: 1.2,
        colors: [
          Color(0xFF140608),
          Color(0xFF0e0804),
        ],
      ),
      accentColor: const Color(0xFFffd880),
      textColor: const Color(0xFFf8ede0),
      mutedTextColor: const Color(0xB8f8ede0),
      glowColor: const Color(0x66ffcf7a),
      particleType: ParticleType.lightMote,
      ambientMotionParams: const AmbientMotionParams(
        amplitude: 1.5,
        period: Duration(seconds: 10),
        type: MotionType.sine,
      ),
      vignetteIntensity: 0.5,
      vignetteColor: const Color(0x80140608),
    ),
  };

  static SceneConfig forAtmosphere(AtmosphereType type) {
    return _registry[type] ?? _registry[AtmosphereType.forest]!;
  }

  static List<SceneConfig> get all => _registry.values.toList();
}
