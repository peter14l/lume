import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/content_block.dart';
import '../../domain/entities/scene_config.dart';
import '../controllers/fx_controller.dart';
import '../widgets/atmosphere_layer.dart';
import '../widgets/prose_layer.dart';
import '../widgets/reveal_animations.dart';

class ReaderScreen extends ConsumerStatefulWidget {
  const ReaderScreen({super.key});

  @override
  ConsumerState<ReaderScreen> createState() => _ReaderScreenState();
}

class _ReaderScreenState extends ConsumerState<ReaderScreen>
    with SingleTickerProviderStateMixin {
  AtmosphereType _currentAtmosphere = AtmosphereType.forest;
  BeatType? _currentBeat;

  @override
  Widget build(BuildContext context) {
    final config = SceneConfig.forAtmosphere(_currentAtmosphere);

    return Scaffold(
      body: AtmosphereLayer(
        config: config,
        child: SafeArea(
          child: Column(
            children: [
              _buildControls(),
              Expanded(
                child: _buildContent(config),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildControls() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.black.withOpacity(0.5),
        borderRadius: const BorderRadius.vertical(
          bottom: Radius.circular(16),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          _buildSceneSelector(),
          const SizedBox(height: 12),
          _buildFxControls(),
          const SizedBox(height: 12),
          _buildBeatControls(),
        ],
      ),
    );
  }

  Widget _buildSceneSelector() {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      alignment: WrapAlignment.center,
      children: SceneConfig.all.map((config) {
        final isSelected = _currentAtmosphere == config.type;
        return ChoiceChip(
          label: Text(config.label),
          selected: isSelected,
          onSelected: (_) => setState(() => _currentAtmosphere = config.type),
          backgroundColor: config.accentColor.withOpacity(0.2),
          selectedColor: config.accentColor,
          labelStyle: TextStyle(
            color: isSelected ? Colors.black : config.accentColor,
          ),
        );
      }).toList(),
    );
  }

  Widget _buildFxControls() {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      alignment: WrapAlignment.center,
      children: [
        _buildFxButton('Rumble', FxType.rumble, Colors.orange),
        _buildFxButton('Flash', FxType.flash, Colors.yellow),
        _buildFxButton('Dim', FxType.dim, Colors.blueGrey),
        ElevatedButton(
          onPressed: () {
            ref.read(fxControllerProvider.notifier).restoreBrightness();
          },
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.green,
            foregroundColor: Colors.white,
          ),
          child: const Text('Restore'),
        ),
      ],
    );
  }

  Widget _buildFxButton(String label, FxType type, Color color) {
    return ElevatedButton(
      onPressed: () {
        ref.read(fxControllerProvider.notifier).triggerFx(
          type,
          color: type == FxType.flash ? color : null,
          intensity: 1.0,
        );
      },
      style: ElevatedButton.styleFrom(
        backgroundColor: color.withOpacity(0.8),
        foregroundColor: Colors.white,
      ),
      child: Text(label),
    );
  }

  Widget _buildBeatControls() {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      alignment: WrapAlignment.center,
      children: [
        _buildBeatButton('Pause', BeatType.pause, Icons.pause),
        _buildBeatButton('Breathe', BeatType.breathe, Icons.air),
        _buildBeatButton('Heartbeat', BeatType.heartbeat, Icons.favorite),
        ElevatedButton.icon(
          onPressed: () {
            ref.read(fxControllerProvider.notifier).stopBeat();
            setState(() => _currentBeat = null);
          },
          icon: const Icon(Icons.stop),
          label: const Text('Stop Beat'),
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.red.withOpacity(0.8),
            foregroundColor: Colors.white,
          ),
        ),
      ],
    );
  }

  Widget _buildBeatButton(String label, BeatType beat, IconData icon) {
    final isActive = _currentBeat == beat;
    return ElevatedButton.icon(
      onPressed: () {
        ref.read(fxControllerProvider.notifier).applyBeat(beat);
        setState(() => _currentBeat = beat);
      },
      icon: Icon(icon),
      label: Text(label),
      style: ElevatedButton.styleFrom(
        backgroundColor: isActive 
            ? Colors.purple 
            : Colors.purple.withOpacity(0.5),
        foregroundColor: Colors.white,
      ),
    );
  }

  Widget _buildContent(SceneConfig config) {
    final blocks = _buildSampleBlocks();
    
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640),
        child: ProseLayer(
          blocks: blocks,
          config: config,
          revealType: RevealType.paragraph,
          highContrast: false,
          enableLazyLoading: true,
        ),
      ),
    );
  }

  List<ContentBlock> _buildSampleBlocks() {
    return [
      const ChapterBlock(
        id: 'ch1',
        title: 'Chapter I',
        subtitle: 'The Ancient Wood',
        atmosphere: AtmosphereType.forest,
      ),
      ProseBlock(
        id: 'p1',
        spans: [
          const InlineSpanData(
            text: 'The old forest breathed with ancient rhythm. Each tree stood as a silent sentinel, their branches weaving patterns against the fading light.',
          ),
        ],
      ),
      ProseBlock(
        id: 'p2',
        spans: [
          const InlineSpanData(text: 'Through the canopy, '),
          const InlineSpanData(
            text: 'fireflies',
            style: InlineStyle(clazz: 'glow'),
          ),
          const InlineSpanData(
            text: ' drifted like scattered stars, their bioluminescence pulsing in waves that matched the heartbeat of the earth itself.',
          ),
        ],
      ),
      const BeatBlock(
        id: 'b1',
        beatType: BeatType.breathe,
      ),
      ProseBlock(
        id: 'p3',
        spans: [
          const InlineSpanData(
            text: 'Somewhere in the darkness, something stirred. ',
            style: InlineStyle(clazz: 'whisper'),
          ),
          const InlineSpanData(
            text: 'Not with malice, but with the quiet curiosity of a world that had existed long before human footsteps.',
            style: InlineStyle(clazz: 'whisper'),
          ),
        ],
      ),
      ProseBlock(
        id: 'p4',
        spans: [
          const InlineSpanData(text: 'The '),
          const InlineSpanData(
            text: 'ancient secret',
            style: InlineStyle(clazz: 'redacted'),
          ),
          const InlineSpanData(text: ' lay hidden beneath the roots, waiting for one who could understand its true nature.'),
        ],
      ),
      const FxBlock(
        id: 'fx1',
        trigger: FxTrigger.pulse,
        intensity: 0.5,
      ),
      ProseBlock(
        id: 'p5',
        spans: [
          const InlineSpanData(
            text: 'As the moon rose higher, casting silver light through the canopy, the forest seemed to hold its breath in anticipation of what was to come.',
          ),
        ],
      ),
    ];
  }
}
