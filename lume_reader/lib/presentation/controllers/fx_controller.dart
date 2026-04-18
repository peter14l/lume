import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/scene_config.dart';

enum FxType {
  rumble,
  flash,
  dim,
}

enum FxState {
  idle,
  rumbling,
  flashing,
  dimming,
}

class FxData {
  final FxState state;
  final double rumbleOffsetX;
  final double rumbleOffsetY;
  final double flashOpacity;
  final Color? flashColor;
  final double dimOpacity;
  final double vignettePulse;

  const FxData({
    this.state = FxState.idle,
    this.rumbleOffsetX = 0,
    this.rumbleOffsetY = 0,
    this.flashOpacity = 0,
    this.flashColor,
    this.dimOpacity = 1.0,
    this.vignettePulse = 1.0,
  });

  FxData copyWith({
    FxState? state,
    double? rumbleOffsetX,
    double? rumbleOffsetY,
    double? flashOpacity,
    Color? flashColor,
    double? dimOpacity,
    double? vignettePulse,
  }) {
    return FxData(
      state: state ?? this.state,
      rumbleOffsetX: rumbleOffsetX ?? this.rumbleOffsetX,
      rumbleOffsetY: rumbleOffsetY ?? this.rumbleOffsetY,
      flashOpacity: flashOpacity ?? this.flashOpacity,
      flashColor: flashColor ?? this.flashColor,
      dimOpacity: dimOpacity ?? this.dimOpacity,
      vignettePulse: vignettePulse ?? this.vignettePulse,
    );
  }
}

class FxController extends StateNotifier<FxData> {
  AnimationController? _rumbleController;
  AnimationController? _flashController;
  AnimationController? _dimController;
  AnimationController? _vignetteController;

  TickerProvider? _vsync;

  FxController() : super(const FxData());

  void initialize(TickerProvider vsync) {
    _vsync = vsync;
  }

  void triggerFx(FxType type, {Color? color, double intensity = 1.0}) {
    switch (type) {
      case FxType.rumble:
        _triggerRumble(intensity);
        break;
      case FxType.flash:
        _triggerFlash(color, intensity);
        break;
      case FxType.dim:
        _triggerDim(intensity);
        break;
    }
  }

  void _triggerRumble(double intensity) {
    _rumbleController?.dispose();
    _rumbleController = AnimationController(
      vsync: _vsync!,
      duration: const Duration(milliseconds: 500),
    );

    final shakeIntensity = 8.0 * intensity;

    _rumbleController!.addListener(() {
      final progress = _rumbleController!.value;
      final decay = 1.0 - progress;
      final offsetX = (progress * 7919 % 2 - 1) * shakeIntensity * decay;
      final offsetY = (progress * 3571 % 2 - 1) * shakeIntensity * decay;

      state = state.copyWith(
        state: FxState.rumbling,
        rumbleOffsetX: offsetX,
        rumbleOffsetY: offsetY,
      );
    });

    _rumbleController!.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        state = state.copyWith(
          state: FxState.idle,
          rumbleOffsetX: 0,
          rumbleOffsetY: 0,
        );
      }
    });

    _rumbleController!.forward(from: 0);
  }

  void _triggerFlash(Color? color, double intensity) {
    _flashController?.dispose();
    _flashController = AnimationController(
      vsync: _vsync!,
      duration: const Duration(milliseconds: 600),
    );

    final flashColor = color ?? Colors.white;

    _flashController!.addListener(() {
      final progress = _flashController!.value;
      double opacity;
      
      if (progress < 0.3) {
        opacity = progress / 0.3;
      } else {
        opacity = 1.0 - (progress - 0.3) / 0.7;
      }
      
      opacity *= intensity;

      state = state.copyWith(
        state: FxState.flashing,
        flashOpacity: opacity,
        flashColor: flashColor,
      );
    });

    _flashController!.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        state = state.copyWith(
          state: FxState.idle,
          flashOpacity: 0,
        );
      }
    });

    _flashController!.forward(from: 0);
  }

  void _triggerDim(double intensity) {
    _dimController?.dispose();
    _dimController = AnimationController(
      vsync: _vsync!,
      duration: const Duration(milliseconds: 800),
    );

    final startOpacity = state.dimOpacity;
    final targetOpacity = 1.0 - (0.5 * intensity);

    _dimController!.addListener(() {
      final progress = _dimController!.value;
      final opacity = startOpacity + (targetOpacity - startOpacity) * progress;

      state = state.copyWith(
        state: FxState.dimming,
        dimOpacity: opacity,
      );
    });

    _dimController!.forward(from: 0);
  }

  void restoreBrightness() {
    if (state.dimOpacity >= 1.0) return;

    _dimController?.dispose();
    _dimController = AnimationController(
      vsync: _vsync!,
      duration: const Duration(milliseconds: 600),
    );

    final startOpacity = state.dimOpacity;

    _dimController!.addListener(() {
      final progress = _dimController!.value;
      final opacity = startOpacity + (1.0 - startOpacity) * progress;

      state = state.copyWith(
        dimOpacity: opacity,
      );
    });

    _dimController!.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        state = state.copyWith(state: FxState.idle);
      }
    });

    _dimController!.forward(from: 0);
  }

  void applyBeat(BeatType beat) {
    _vignetteController?.dispose();

    switch (beat) {
      case BeatType.pause:
        state = state.copyWith(
          vignettePulse: 1.0,
        );
        break;

      case BeatType.breathe:
        _vignetteController = AnimationController(
          vsync: _vsync!,
          duration: const Duration(seconds: 8),
        );

        _vignetteController!.addListener(() {
          final t = _vignetteController!.value * 2 * 3.14159;
          final pulse = 1.0 + sin(t) * 0.05;

          state = state.copyWith(
            vignettePulse: pulse,
          );
        });

        _vignetteController!.repeat();
        break;

      case BeatType.heartbeat:
        _vignetteController = AnimationController(
          vsync: _vsync!,
          duration: const Duration(milliseconds: 800),
        );

        _vignetteController!.addListener(() {
          final progress = _vignetteController!.value;
          double pulse = 1.0;

          if (progress < 0.2) {
            pulse = 1.0 + progress * 0.4;
          } else if (progress < 0.4) {
            pulse = 1.08 - (progress - 0.2) * 0.3;
          } else if (progress < 0.6) {
            pulse = 1.0 + (progress - 0.4) * 0.4;
          } else {
            pulse = 1.08 - (progress - 0.6) * 0.2;
          }

          state = state.copyWith(
            vignettePulse: pulse,
          );
        });

        _vignetteController!.repeat();
        break;
    }
  }

  void stopBeat() {
    _vignetteController?.dispose();
    _vignetteController = null;
    state = state.copyWith(vignettePulse: 1.0);
  }

  void reset() {
    _rumbleController?.dispose();
    _flashController?.dispose();
    _dimController?.dispose();
    _vignetteController?.dispose();

    _rumbleController = null;
    _flashController = null;
    _dimController = null;
    _vignetteController = null;

    state = const FxData();
  }

  @override
  void dispose() {
    reset();
    super.dispose();
  }
}

final fxControllerProvider = StateNotifierProvider<FxController, FxData>((ref) {
  return FxController();
});
