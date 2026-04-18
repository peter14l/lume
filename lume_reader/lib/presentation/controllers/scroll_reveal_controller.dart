import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/content_block.dart';
import '../../domain/entities/scene_config.dart';
import 'fx_controller.dart';
import 'particle_system_controller.dart';

class ScrollRevealState {
  final double scrollOffset;
  final double viewportHeight;
  final Set<String> activeBlockIds;
  final Map<String, double> blockVisibility;

  const ScrollRevealState({
    this.scrollOffset = 0,
    this.viewportHeight = 0,
    this.activeBlockIds = const {},
    this.blockVisibility = const {},
  });

  ScrollRevealState copyWith({
    double? scrollOffset,
    double? viewportHeight,
    Set<String>? activeBlockIds,
    Map<String, double>? blockVisibility,
  }) {
    return ScrollRevealState(
      scrollOffset: scrollOffset ?? this.scrollOffset,
      viewportHeight: viewportHeight ?? this.viewportHeight,
      activeBlockIds: activeBlockIds ?? this.activeBlockIds,
      blockVisibility: blockVisibility ?? this.blockVisibility,
    );
  }

  bool isBlockActive(String blockId) => activeBlockIds.contains(blockId);
  double getBlockVisibility(String blockId) => blockVisibility[blockId] ?? 0.0;
}

class BlockGeometry {
  final String blockId;
  final double top;
  final double bottom;
  final BlockType type;

  const BlockGeometry({
    required this.blockId,
    required this.top,
    required this.bottom,
    required this.type,
  });

  double get height => bottom - top;
  double get center => (top + bottom) / 2;
}

class ScrollRevealController extends StateNotifier<ScrollRevealState> {
  final List<BlockGeometry> _blockGeometries = [];
  final FxController? _fxController;
  final ParticleSystemController? _particleController;
  
  static const double activeZoneRatio = 0.2;

  ScrollRevealController({
    FxController? fxController,
    ParticleSystemController? particleController,
  })  : _fxController = fxController,
        _particleController = particleController,
        super(const ScrollRevealState());

  void registerBlockGeometry(BlockGeometry geometry) {
    final existingIndex = _blockGeometries.indexWhere(
      (g) => g.blockId == geometry.blockId,
    );
    if (existingIndex >= 0) {
      _blockGeometries[existingIndex] = geometry;
    } else {
      _blockGeometries.add(geometry);
    }
    _blockGeometries.sort((a, b) => a.top.compareTo(b.top));
  }

  void unregisterBlockGeometry(String blockId) {
    _blockGeometries.removeWhere((g) => g.blockId == blockId);
  }

  void onScroll(ScrollMetrics metrics) {
    state = state.copyWith(
      scrollOffset: metrics.pixels,
      viewportHeight: metrics.viewportDimension,
    );
    _updateActiveBlocks();
  }

  void _updateActiveBlocks() {
    if (state.viewportHeight <= 0) return;

    final activeZoneTop = state.scrollOffset + state.viewportHeight * (0.5 - activeZoneRatio / 2);
    final activeZoneBottom = state.scrollOffset + state.viewportHeight * (0.5 + activeZoneRatio / 2);

    final newActiveIds = <String>{};
    final newVisibility = <String, double>{};

    for (final geometry in _blockGeometries) {
      final visibility = _calculateVisibility(
        geometry.top,
        geometry.bottom,
        state.scrollOffset,
        state.scrollOffset + state.viewportHeight,
      );
      newVisibility[geometry.blockId] = visibility;

      if (geometry.center >= activeZoneTop && geometry.center <= activeZoneBottom) {
        newActiveIds.add(geometry.blockId);
        _triggerBlockEffect(geometry);
      }
    }

    state = state.copyWith(
      activeBlockIds: newActiveIds,
      blockVisibility: newVisibility,
    );
  }

  double _calculateVisibility(
    double blockTop,
    double blockBottom,
    double viewportTop,
    double viewportBottom,
  ) {
    final visibleTop = blockTop.clamp(viewportTop, viewportBottom);
    final visibleBottom = blockBottom.clamp(viewportTop, viewportBottom);
    final visibleHeight = visibleBottom - visibleTop;
    final blockHeight = blockBottom - blockTop;
    
    if (blockHeight <= 0) return 0.0;
    return (visibleHeight / blockHeight).clamp(0.0, 1.0);
  }

  void _triggerBlockEffect(BlockGeometry geometry) {
    if (!state.activeBlockIds.contains(geometry.blockId)) {
      switch (geometry.type) {
        case BlockType.fx:
          _handleFxBlock(geometry.blockId);
          break;
        case BlockType.beat:
          _handleBeatBlock(geometry.blockId);
          break;
        default:
          break;
      }
    }
  }

  void _handleFxBlock(String blockId) {
    _fxController?.triggerFx(FxType.rumble, intensity: 0.3);
  }

  void _handleBeatBlock(String blockId) {
    _particleController?.setBeatTempo(BeatType.breathe);
  }

  void clear() {
    _blockGeometries.clear();
    state = const ScrollRevealState();
  }

  @override
  void dispose() {
    _blockGeometries.clear();
    super.dispose();
  }
}

final scrollRevealControllerProvider = StateNotifierProvider<ScrollRevealController, ScrollRevealState>((ref) {
  final fxController = ref.read(fxControllerProvider.notifier);
  return ScrollRevealController(fxController: fxController);
});
