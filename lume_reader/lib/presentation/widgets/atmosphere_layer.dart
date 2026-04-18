import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/particle.dart';
import '../../domain/entities/scene_config.dart';
import '../controllers/particle_system_controller.dart';
import '../controllers/fx_controller.dart';
import 'particle_painter.dart';

class AtmosphereLayer extends ConsumerStatefulWidget {
  final SceneConfig config;
  final Widget child;

  const AtmosphereLayer({
    super.key,
    required this.config,
    required this.child,
  });

  @override
  ConsumerState<AtmosphereLayer> createState() => _AtmosphereLayerState();
}

class _AtmosphereLayerState extends ConsumerState<AtmosphereLayer>
    with TickerProviderStateMixin {
  late final ParticleSystemController _particleController;
  final List<Particle> _particles = [];

  @override
  void initState() {
    super.initState();
    _particleController = ParticleSystemController();
    _particleController.onUpdate = (particles) {
      setState(() {
        _particles.clear();
        _particles.addAll(particles);
      });
    };
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final fxController = ref.read(fxControllerProvider.notifier);
    fxController.initialize(this);
  }

  @override
  void didUpdateWidget(AtmosphereLayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.config.type != widget.config.type) {
      _particleController.stop();
      _particles.clear();
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _initializeParticleSystem();
      });
    }
  }

  void _initializeParticleSystem() {
    final size = MediaQuery.of(context).size;
    _particleController.initialize(widget.config, size);
    _particleController.start(this);
  }

  @override
  void dispose() {
    _particleController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final fxData = ref.watch(fxControllerProvider);

    return LayoutBuilder(
      builder: (context, constraints) {
        final size = Size(constraints.maxWidth, constraints.maxHeight);
        
        return Transform.translate(
          offset: Offset(fxData.rumbleOffsetX, fxData.rumbleOffsetY),
          child: Stack(
            fit: StackFit.expand,
            children: [
              _buildBackground(),
              _buildVignette(fxData.vignettePulse),
              RepaintBoundary(
                child: CustomPaint(
                  size: size,
                  painter: ParticlePainter(
                    particles: _particles,
                    particleType: widget.config.particleType,
                    accentColor: widget.config.accentColor,
                  ),
                ),
              ),
              Opacity(
                opacity: fxData.dimOpacity,
                child: widget.child,
              ),
              _buildFlashOverlay(fxData),
            ],
          ),
        );
      },
    );
  }

  Widget _buildBackground() {
    return Container(
      decoration: BoxDecoration(
        gradient: widget.config.bgGradient,
      ),
    );
  }

  Widget _buildVignette(double pulse) {
    return Container(
      decoration: BoxDecoration(
        gradient: RadialGradient(
          center: Alignment.center,
          radius: 1.5,
          colors: [
            Colors.transparent,
            widget.config.vignetteColor.withOpacity(
              widget.config.vignetteIntensity * pulse,
            ),
          ],
          stops: const [0.4, 1.0],
        ),
      ),
    );
  }

  Widget _buildFlashOverlay(FxData fxData) {
    if (fxData.flashOpacity <= 0) {
      return const SizedBox.shrink();
    }

    return Container(
      color: (fxData.flashColor ?? Colors.white).withOpacity(fxData.flashOpacity),
    );
  }
}
