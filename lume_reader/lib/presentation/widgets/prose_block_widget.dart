import 'package:flutter/material.dart';
import '../../domain/entities/content_block.dart';
import '../../domain/entities/scene_config.dart';
import '../controllers/scroll_reveal_controller.dart';
import 'styled_span_builder.dart';
import 'reveal_animations.dart';

class ProseBlockWidget extends StatefulWidget {
  final ProseBlock block;
  final SceneConfig config;
  final ScrollRevealState revealState;
  final bool highContrast;
  final RevealType revealType;
  final VoidCallback? onGeometryChanged;

  const ProseBlockWidget({
    super.key,
    required this.block,
    required this.config,
    required this.revealState,
    this.highContrast = false,
    this.revealType = RevealType.paragraph,
    this.onGeometryChanged,
  });

  @override
  State<ProseBlockWidget> createState() => _ProseBlockWidgetState();
}

class _ProseBlockWidgetState extends State<ProseBlockWidget>
    with SingleTickerProviderStateMixin {
  late final LazyRevealController _revealController;
  final GlobalKey _blockKey = GlobalKey();
  bool _geometryReported = false;

  @override
  void initState() {
    super.initState();
    _revealController = LazyRevealController(
      vsync: this,
      defaultRevealType: widget.revealType,
    );
    _revealController.prepareBlock(widget.block.id);
  }

  @override
  void didUpdateWidget(ProseBlockWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    
    if (oldWidget.block.id != widget.block.id) {
      _revealController.disposeBlock(oldWidget.block.id);
      _revealController.prepareBlock(widget.block.id);
      _geometryReported = false;
    }

    final visibility = widget.revealState.getBlockVisibility(widget.block.id);
    if (visibility > 0.3 && !_revealController.isRevealed(widget.block.id)) {
      _revealController.revealBlock(widget.block.id);
    }
  }

  @override
  void dispose() {
    _revealController.disposeBlock(widget.block.id);
    _revealController.dispose();
    super.dispose();
  }

  void _reportGeometry() {
    if (_geometryReported) return;
    
    final renderBox = _blockKey.currentContext?.findRenderObject() as RenderBox?;
    if (renderBox == null) return;

    widget.onGeometryChanged?.call();
    _geometryReported = true;
  }

  @override
  Widget build(BuildContext context) {
    WidgetsBinding.instance.addPostFrameCallback((_) => _reportGeometry());

    final animation = _revealController.getAnimation(widget.block.id);
    final spans = _buildSpans();

    Widget content = RichText(
      text: TextSpan(children: spans),
    );

    if (animation != null) {
      content = RevealAnimations.wrapParagraph(
        animation: animation,
        type: widget.revealType,
        child: content,
      );
    }

    return Container(
      key: _blockKey,
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: content,
    );
  }

  List<InlineSpan> _buildSpans() {
    final builder = StyledSpanBuilder(
      config: widget.config,
      highContrast: widget.highContrast,
    );
    return builder.buildSpans(widget.block.spans);
  }
}

class FxBlockWidget extends StatelessWidget {
  final FxBlock block;
  final SceneConfig config;

  const FxBlockWidget({
    super.key,
    required this.block,
    required this.config,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 16),
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
      decoration: BoxDecoration(
        border: Border.all(
          color: config.accentColor.withOpacity(0.3),
          width: 1,
        ),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            _getIconForTrigger(block.trigger),
            size: 16,
            color: config.accentColor.withOpacity(0.6),
          ),
          const SizedBox(width: 8),
          Text(
            '@fx ${_getTriggerLabel(block.trigger)}',
            style: TextStyle(
              fontSize: 14,
              color: config.accentColor.withOpacity(0.6),
              fontFamily: 'monospace',
            ),
          ),
        ],
      ),
    );
  }

  IconData _getIconForTrigger(FxTrigger trigger) {
    return switch (trigger) {
      FxTrigger.rumble => Icons.vibration,
      FxTrigger.flash => Icons.flash_on,
      FxTrigger.dim => Icons.brightness_2,
      FxTrigger.shake => Icons.swap_horiz,
      FxTrigger.pulse => Icons.favorite,
    };
  }

  String _getTriggerLabel(FxTrigger trigger) {
    return switch (trigger) {
      FxTrigger.rumble => 'rumble',
      FxTrigger.flash => 'flash',
      FxTrigger.dim => 'dim',
      FxTrigger.shake => 'shake',
      FxTrigger.pulse => 'pulse',
    };
  }
}

class BeatBlockWidget extends StatelessWidget {
  final BeatBlock block;
  final SceneConfig config;

  const BeatBlockWidget({
    super.key,
    required this.block,
    required this.config,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 24),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
        decoration: BoxDecoration(
          border: Border.all(
            color: config.accentColor.withOpacity(0.5),
            width: 1,
          ),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              _getIconForBeat(block.beatType),
              size: 16,
              color: config.accentColor,
            ),
            const SizedBox(width: 8),
            Text(
              '@beat ${_getBeatLabel(block.beatType)}',
              style: TextStyle(
                fontSize: 14,
                color: config.accentColor,
                fontFamily: 'monospace',
              ),
            ),
          ],
        ),
      ),
    );
  }

  IconData _getIconForBeat(BeatType beatType) {
    return switch (beatType) {
      BeatType.pause => Icons.pause,
      BeatType.breathe => Icons.air,
      BeatType.heartbeat => Icons.favorite,
    };
  }

  String _getBeatLabel(BeatType beatType) {
    return switch (beatType) {
      BeatType.pause => 'pause',
      BeatType.breathe => 'breathe',
      BeatType.heartbeat => 'heartbeat',
    };
  }
}

class ChapterBlockWidget extends StatelessWidget {
  final ChapterBlock block;
  final SceneConfig config;

  const ChapterBlockWidget({
    super.key,
    required this.block,
    required this.config,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 48),
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            block.title,
            style: TextStyle(
              fontSize: 32,
              fontWeight: FontWeight.w300,
              color: config.textColor,
              fontFamily: 'Playfair Display',
              letterSpacing: 2,
            ),
          ),
          if (block.subtitle != null) ...[
            const SizedBox(height: 8),
            Text(
              block.subtitle!,
              style: TextStyle(
                fontSize: 16,
                color: config.mutedTextColor,
                fontFamily: 'Lora',
                fontStyle: FontStyle.italic,
              ),
            ),
          ],
          const SizedBox(height: 16),
          Container(
            height: 2,
            width: 80,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  config.accentColor,
                  config.accentColor.withOpacity(0.0),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
