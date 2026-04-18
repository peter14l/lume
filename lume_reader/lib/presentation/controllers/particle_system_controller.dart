import 'dart:math';
import 'dart:ui';
import 'package:flutter/scheduler.dart';
import '../../domain/entities/particle.dart';
import '../../domain/entities/scene_config.dart';

class ParticleSystemController {
  final List<Particle> _particles = [];
  Ticker? _ticker;
  Duration _lastElapsed = Duration.zero;
  final Random _random = Random();
  
  Size _canvasSize = Size.zero;
  SceneConfig? _config;
  
  double _spawnAccumulator = 0;
  double _targetSpawnRate = 0.5;
  int _maxParticles = 40;
  bool _isPaused = false;
  
  Function(List<Particle> particles)? onUpdate;

  List<Particle> get particles => List.unmodifiable(_particles);
  bool get isRunning => _ticker?.isActive ?? false;

  void initialize(SceneConfig config, Size canvasSize) {
    _config = config;
    _canvasSize = canvasSize;
    _particles.clear();
    
    _setupSpawnParams(config.particleType);
  }

  void _setupSpawnParams(ParticleType type) {
    switch (type) {
      case ParticleType.firefly:
        _targetSpawnRate = 0.6;
        _maxParticles = 40;
        break;
      case ParticleType.seaDrift:
        _targetSpawnRate = 0.8;
        _maxParticles = 35;
        break;
      case ParticleType.ember:
        _targetSpawnRate = 0.2;
        _maxParticles = 60;
        break;
      case ParticleType.snowflake:
        _targetSpawnRate = 0.3;
        _maxParticles = 80;
        break;
      case ParticleType.voidDust:
        _targetSpawnRate = 1.0;
        _maxParticles = 50;
        break;
      case ParticleType.sand:
        _targetSpawnRate = 0.4;
        _maxParticles = 70;
        break;
      case ParticleType.rain:
        _targetSpawnRate = 0.03;
        _maxParticles = 200;
        break;
      case ParticleType.lightMote:
        _targetSpawnRate = 0.7;
        _maxParticles = 30;
        break;
    }
  }

  void start(TickerProvider vsync) {
    _ticker?.dispose();
    _ticker = vsync.createTicker(_onTick);
    _ticker?.start();
    _lastElapsed = Duration.zero;
  }

  void stop() {
    _ticker?.stop();
    _ticker?.dispose();
    _ticker = null;
  }

  void pause() {
    _isPaused = true;
    _ticker?.muted = true;
  }

  void resume() {
    _isPaused = false;
    _ticker?.muted = false;
  }

  void setBeatTempo(BeatType beat) {
    switch (beat) {
      case BeatType.pause:
        _ticker?.muted = true;
        break;
      case BeatType.breathe:
        _ticker?.muted = false;
        _targetSpawnRate = _targetSpawnRate * 0.6;
        break;
      case BeatType.heartbeat:
        _ticker?.muted = false;
        _targetSpawnRate = _targetSpawnRate * 1.4;
        break;
    }
  }

  void _onTick(Duration elapsed) {
    if (_lastElapsed == Duration.zero) {
      _lastElapsed = elapsed;
      return;
    }

    final dt = (elapsed - _lastElapsed).inMilliseconds / 1000.0;
    _lastElapsed = elapsed;

    if (dt > 0.1) return;

    _update(dt);
    onUpdate?.call(_particles);
  }

  void _update(double dt) {
    if (_config == null) return;

    _spawnAccumulator += dt;
    
    while (_spawnAccumulator >= _targetSpawnRate && _particles.length < _maxParticles) {
      _spawnParticle();
      _spawnAccumulator -= _targetSpawnRate;
    }

    for (var i = _particles.length - 1; i >= 0; i--) {
      _particles[i].update(dt, _canvasSize);
      if (_particles[i].isDead) {
        _particles.removeAt(i);
      }
    }
  }

  void _spawnParticle() {
    if (_config == null) return;

    final particle = _createParticleForType(_config!.particleType);
    if (particle != null) {
      _particles.add(particle);
    }
  }

  Particle? _createParticleForType(ParticleType type) {
    final x = _random.nextDouble() * _canvasSize.width;
    final y = _random.nextDouble() * _canvasSize.height;

    switch (type) {
      case ParticleType.firefly:
        return _createFirefly(x, y);
      case ParticleType.seaDrift:
        return _createSeaDrift(x, y);
      case ParticleType.ember:
        return _createEmber(x, y);
      case ParticleType.snowflake:
        return _createSnowflake(x, y);
      case ParticleType.voidDust:
        return _createVoidDust(x, y);
      case ParticleType.sand:
        return _createSand(x, y);
      case ParticleType.rain:
        return _createRain();
      case ParticleType.lightMote:
        return _createLightMote(x, y);
    }
  }

  FireflyParticle _createFirefly(double x, double y) {
    final size = 2.0 + _random.nextDouble() * 2.0;
    final opacity = 0.4 + _random.nextDouble() * 0.5;
    final speedY = -(0.3 + _random.nextDouble() * 0.5);
    final lifetime = 6.0 + _random.nextDouble() * 6.0;
    
    return FireflyParticle(
      x: x,
      y: y,
      vx: 0,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0xFF7fff9a),
      bloomColor: const Color(0xFF4aff6a),
      driftAmplitude: 15 + _random.nextDouble() * 25,
      driftPeriod: 3.0 + _random.nextDouble() * 4.0,
      flickerAmplitude: 0.3,
      flickerPeriod: 1.5 + _random.nextDouble() * 1.5,
    );
  }

  Particle _createSeaDrift(double x, double y) {
    final size = 2.0 + _random.nextDouble() * 4.0;
    final opacity = 0.3 + _random.nextDouble() * 0.4;
    final speedX = (_random.nextDouble() - 0.5) * 0.5;
    final speedY = (_random.nextDouble() - 0.5) * 0.2;
    final lifetime = 8.0 + _random.nextDouble() * 8.0;
    
    return Particle(
      x: x,
      y: y,
      vx: speedX,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0xFF7dd9ff),
      bloomColor: const Color(0xFF4ac8ff),
    );
  }

  EmberParticle _createEmber(double x, double y) {
    final size = 1.5 + _random.nextDouble() * 2.0;
    final opacity = 0.5 + _random.nextDouble() * 0.5;
    final speedY = -(1.0 + _random.nextDouble() * 2.0);
    final lifetime = 2.0 + _random.nextDouble() * 3.0;
    
    return EmberParticle(
      x: x,
      y: _canvasSize.height - 20 - _random.nextDouble() * 100,
      vx: (_random.nextDouble() - 0.5) * 0.5,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0xFFff8c2a),
      bloomColor: const Color(0xFFff4500),
      noiseOffsetX: _random.nextDouble() * 1000,
      noiseOffsetY: _random.nextDouble() * 1000,
      turbulenceStrength: 20 + _random.nextDouble() * 40,
      flickerSpeed: 10 + _random.nextDouble() * 20,
    );
  }

  SnowflakeParticle _createSnowflake(double x, double y) {
    final size = 1.5 + _random.nextDouble() * 3.5;
    final opacity = 0.4 + _random.nextDouble() * 0.45;
    final speedY = 0.4 + _random.nextDouble() * 0.8;
    final lifetime = 5.0 + _random.nextDouble() * 7.0;
    
    return SnowflakeParticle(
      x: x,
      y: -10,
      vx: 0,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0xFFc8e8ff),
      rotation: _random.nextDouble() * pi * 2,
      rotationSpeed: (_random.nextDouble() - 0.5) * 4,
      driftAmplitude: 10 + _random.nextDouble() * 20,
      driftPeriod: 4.0 + _random.nextDouble() * 6.0,
    );
  }

  Particle _createVoidDust(double x, double y) {
    final size = 1.0 + _random.nextDouble() * 2.0;
    final opacity = 0.2 + _random.nextDouble() * 0.4;
    final speedX = (_random.nextDouble() - 0.5) * 0.25;
    final speedY = (_random.nextDouble() - 0.5) * 0.25;
    final lifetime = 10.0 + _random.nextDouble() * 10.0;
    
    return Particle(
      x: x,
      y: y,
      vx: speedX,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0x99b89fff),
    );
  }

  Particle _createSand(double x, double y) {
    final size = 1.0 + _random.nextDouble() * 2.0;
    final opacity = 0.2 + _random.nextDouble() * 0.3;
    final speedX = 0.5 + _random.nextDouble() * 1.5;
    final lifetime = 3.0 + _random.nextDouble() * 5.0;
    
    return Particle(
      x: -10,
      y: _random.nextDouble() * _canvasSize.height,
      vx: speedX,
      vy: (_random.nextDouble() - 0.5) * 0.3,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0x80d4a85a),
    );
  }

  Particle _createRain() {
    final size = 8.0 + _random.nextDouble() * 8.0;
    final opacity = 0.3 + _random.nextDouble() * 0.3;
    final speedY = 8.0 + _random.nextDouble() * 6.0;
    final lifetime = 0.5 + _random.nextDouble() * 1.0;
    
    final colors = [
      const Color(0x66ff6090),
      const Color(0x6660b0ff),
      const Color(0x66ffe060),
    ];
    
    return Particle(
      x: _random.nextDouble() * (_canvasSize.width + 100) - 50,
      y: -20,
      vx: -1.0 - _random.nextDouble() * 0.5,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: colors[_random.nextInt(colors.length)],
    );
  }

  Particle _createLightMote(double x, double y) {
    final size = 2.0 + _random.nextDouble() * 3.0;
    final opacity = 0.3 + _random.nextDouble() * 0.4;
    final speedY = -(0.2 + _random.nextDouble() * 0.4);
    final lifetime = 8.0 + _random.nextDouble() * 10.0;
    
    return Particle(
      x: x,
      y: y,
      vx: 0,
      vy: speedY,
      size: size,
      opacity: opacity,
      baseOpacity: opacity,
      lifetime: lifetime,
      color: const Color(0x99ffcf7a),
      bloomColor: const Color(0x66ffd880),
    );
  }

  void dispose() {
    stop();
    _particles.clear();
  }
}
