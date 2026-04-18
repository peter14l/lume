import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'presentation/screens/reader_screen.dart';

void main() {
  runApp(
    const ProviderScope(
      child: LumeReaderApp(),
    ),
  );
}

class LumeReaderApp extends StatelessWidget {
  const LumeReaderApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Lume Reader',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: Colors.black,
      ),
      home: const ReaderScreen(),
    );
  }
}
