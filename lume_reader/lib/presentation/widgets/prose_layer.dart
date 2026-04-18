import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/content_block.dart';
import '../../domain/entities/scene_config.dart';
import '../controllers/scroll_reveal_controller.dart';
import '../utils/performance_monitor.dart';
import 'prose_block_widget.dart';
import 'reveal_animations.dart';

class ProseLayer extends ConsumerStatefulWidget {
  final List<ContentBlock> blocks;
  final SceneConfig config;
  final RevealType revealType;
  final bool highContrast;
  final bool enableLazyLoading;
  final int preloadBlockCount;

  const ProseLayer({
    super.key,
    required this.blocks,
    required this.config,
    this.revealType = RevealType.paragraph,
    this.highContrast = false,
    this.enableLazyLoading = true,
    this.preloadBlockCount = 5,
  });

  @override
  ConsumerState<ProseLayer> createState() => _ProseLayerState();
}

class _ProseLayerState extends ConsumerState<ProseLayer> {
  final ScrollController _scrollController = ScrollController();
  final Map<String, GlobalKey> _blockKeys = {};
  final Set<String> _visibleBlocks = {};
  final Set<String> _loadedBlocks = {};

  @override
  void initState() {
    super.initState();
    _initializeBlockKeys();
    _preloadInitialBlocks();
  }

  void _initializeBlockKeys() {
    for (final block in widget.blocks) {
      _blockKeys[block.id] = GlobalKey();
    }
  }

  void _preloadInitialBlocks() {
    final preloadCount = widget.enableLazyLoading 
        ? widget.preloadBlockCount 
        : widget.blocks.length;
    
    for (int i = 0; i < preloadCount && i < widget.blocks.length; i++) {
      _loadedBlocks.add(widget.blocks[i].id);
    }
  }

  @override
  void didUpdateWidget(ProseLayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    
    if (oldWidget.blocks.length != widget.blocks.length ||
        !_areBlocksEqual(oldWidget.blocks, widget.blocks)) {
      _blockKeys.clear();
      _visibleBlocks.clear();
      _loadedBlocks.clear();
      _initializeBlockKeys();
      _preloadInitialBlocks();
    }
  }

  bool _areBlocksEqual(List<ContentBlock> a, List<ContentBlock> b) {
    if (a.length != b.length) return false;
    for (int i = 0; i < a.length; i++) {
      if (a[i].id != b[i].id || a[i].type != b[i].type) return false;
    }
    return true;
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _blockKeys.clear();
    _visibleBlocks.clear();
    _loadedBlocks.clear();
    super.dispose();
  }

  void _onScrollNotification(ScrollNotification notification) {
    final controller = ref.read(scrollRevealControllerProvider.notifier);
    controller.onScroll(notification.metrics);

    if (notification is ScrollUpdateNotification) {
      _updateVisibleBlocks();
    }
  }

  void _updateVisibleBlocks() {
    if (!widget.enableLazyLoading) return;

    final viewportStart = _scrollController.offset;
    final viewportEnd = viewportStart + 
        (_scrollController.position.viewportDimension);
    final preloadMargin = _scrollController.position.viewportDimension;

    final newVisibleBlocks = <String>{};
    
    for (final entry in _blockKeys.entries) {
      final key = entry.value;
      final context = key.currentContext;
      if (context == null) continue;

      final renderBox = context.findRenderObject() as RenderBox?;
      if (renderBox == null) continue;

      final position = renderBox.localToGlobal(Offset.zero);
      final size = renderBox.size;
      final blockTop = position.dy + viewportStart;
      final blockBottom = blockTop + size.height;

      if (blockBottom >= viewportStart - preloadMargin && 
          blockTop <= viewportEnd + preloadMargin) {
        newVisibleBlocks.add(entry.key);
      }
    }

    if (newVisibleBlocks != _visibleBlocks) {
      setState(() {
        _visibleBlocks.clear();
        _visibleBlocks.addAll(newVisibleBlocks);
        _updateLoadedBlocks();
      });
    }
  }

  void _updateLoadedBlocks() {
    final blocksToLoad = <String>{};
    
    for (final visibleId in _visibleBlocks) {
      blocksToLoad.add(visibleId);
      
      final visibleIndex = widget.blocks.indexWhere((b) => b.id == visibleId);
      if (visibleIndex >= 0) {
        for (int i = -2; i <= 2; i++) {
          final preloadIndex = visibleIndex + i;
          if (preloadIndex >= 0 && preloadIndex < widget.blocks.length) {
            blocksToLoad.add(widget.blocks[preloadIndex].id);
          }
        }
      }
    }

    final blocksToUnload = <String>{};
    for (final loadedId in _loadedBlocks) {
      if (!blocksToLoad.contains(loadedId)) {
        final loadedIndex = widget.blocks.indexWhere((b) => b.id == loadedId);
        if (loadedIndex >= 0) {
          bool isFar = true;
          for (final visibleId in _visibleBlocks) {
            final visibleIndex = widget.blocks.indexWhere((b) => b.id == visibleId);
            if ((loadedIndex - visibleIndex).abs() <= 5) {
              isFar = false;
              break;
            }
          }
          if (isFar) blocksToUnload.add(loadedId);
        }
      }
    }

    setState(() {
      _loadedBlocks.addAll(blocksToLoad);
      for (final id in blocksToUnload) {
        _loadedBlocks.remove(id);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final revealState = ref.watch(scrollRevealControllerProvider);

    return RepaintBoundary(
      child: NotificationListener<ScrollNotification>(
        onNotification: (notification) {
          _onScrollNotification(notification);
          return false;
        },
        child: CustomScrollView(
          controller: _scrollController,
          slivers: [
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final block = widget.blocks[index];
                    return _buildBlock(block, revealState);
                  },
                  childCount: widget.blocks.length,
                  findChildIndexCallback: (key) {
                    final valueKey = key as ValueKey<String>;
                    return widget.blocks.indexWhere((b) => b.id == valueKey.value);
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBlock(ContentBlock block, ScrollRevealState revealState) {
    final key = _blockKeys[block.id];
    final shouldLoad = widget.enableLazyLoading ? _loadedBlocks.contains(block.id) : true;

    Widget child;
    if (!shouldLoad) {
      child = Container(
        height: 100,
        color: widget.config.textColor.withOpacity(0.05),
      );
    } else {
      child = switch (block.type) {
        BlockType.prose => ProseBlockWidget(
            key: key,
            block: block as ProseBlock,
            config: widget.config,
            revealState: revealState,
            highContrast: widget.highContrast,
            revealType: widget.revealType,
            onGeometryChanged: () {},
          ),
        BlockType.fx => FxBlockWidget(
            key: key,
            block: block as FxBlock,
            config: widget.config,
          ),
        BlockType.beat => BeatBlockWidget(
            key: key,
            block: block as BeatBlock,
            config: widget.config,
          ),
        BlockType.chapter => ChapterBlockWidget(
            key: key,
            block: block as ChapterBlock,
            config: widget.config,
          ),
      };
    }

    return Container(
      key: ValueKey(block.id),
      child: child,
    );
  }
}

class ProseLayerSettings {
  final bool highContrast;
  final double fontScale;
  final String? fontFamily;
  final RevealType revealType;

  const ProseLayerSettings({
    this.highContrast = false,
    this.fontScale = 1.0,
    this.fontFamily,
    this.revealType = RevealType.paragraph,
  });

  ProseLayerSettings copyWith({
    bool? highContrast,
    double? fontScale,
    String? fontFamily,
    RevealType? revealType,
  }) {
    return ProseLayerSettings(
      highContrast: highContrast ?? this.highContrast,
      fontScale: fontScale ?? this.fontScale,
      fontFamily: fontFamily ?? this.fontFamily,
      revealType: revealType ?? this.revealType,
    );
  }
}

final proseSettingsProvider = StateProvider<ProseLayerSettings>((ref) {
  return const ProseLayerSettings();
});
