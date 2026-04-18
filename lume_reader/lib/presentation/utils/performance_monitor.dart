import 'dart:developer' as developer;

class PerformanceMonitor {
  static const int _targetMicroseconds = 4000; // 4ms target
  static bool _enabled = true;

  static void setEnabled(bool enabled) {
    _enabled = enabled;
  }

  static T track<T>(String operation, T Function() callback) {
    if (!_enabled) return callback();

    final stopwatch = Stopwatch()..start();
    final result = callback();
    stopwatch.stop();

    final elapsed = stopwatch.elapsedMicroseconds;
    if (elapsed > _targetMicroseconds) {
      developer.log(
        'PERF_WARNING: $operation took ${elapsed}μs (target: <${_targetMicroseconds}μs)',
        name: 'LumePerformance',
        level: 900,
      );
    }

    return result;
  }

  static void trackAsync(String operation, Future<void> Function() callback) async {
    if (!_enabled) {
      await callback();
      return;
    }

    final stopwatch = Stopwatch()..start();
    await callback();
    stopwatch.stop();

    final elapsed = stopwatch.elapsedMicroseconds;
    if (elapsed > _targetMicroseconds) {
      developer.log(
        'PERF_WARNING: $operation took ${elapsed}μs (target: <${_targetMicroseconds}μs)',
        name: 'LumePerformance',
        level: 900,
      );
    }
  }
}

class PaintStats {
  int frameCount = 0;
  int violationCount = 0;
  double averageTime = 0;
  double maxTime = 0;

  void record(double elapsedMicroseconds) {
    frameCount++;
    averageTime = (averageTime * (frameCount - 1) + elapsedMicroseconds) / frameCount;
    
    if (elapsedMicroseconds > maxTime) {
      maxTime = elapsedMicroseconds;
    }

    if (elapsedMicroseconds > 4000) {
      violationCount++;
    }
  }

  void reset() {
    frameCount = 0;
    violationCount = 0;
    averageTime = 0;
    maxTime = 0;
  }

  @override
  String toString() {
    final violationRate = frameCount > 0 ? (violationCount / frameCount * 100).toStringAsFixed(1) : '0';
    return 'PaintStats(frames: $frameCount, violations: $violationCount ($violationRate%), avg: ${averageTime.toStringAsFixed(0)}μs, max: ${maxTime.toStringAsFixed(0)}μs)';
  }
}
