import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:google_fonts/google_fonts.dart' hide Config;
import 'app_colors.dart';
import 'main_navigation.dart';
import 'splash_screen.dart';
import 'user_session.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // الصور تنحفظ في الجوال بعد أول مرة (الأصل 200 صورة بس)
  CachedNetworkImageProvider.defaultCacheManager = CacheManager(
    Config('sofrahImages', stalePeriod: const Duration(days: 60), maxNrOfCacheObjects: 6000),
  );
  PaintingBinding.instance.imageCache.maximumSizeBytes = 250 << 20;
  await SfCurrency.restore();
  SfPush.start(); // ignore: discarded_futures, ما نوقف فتح التطبيق عشانها
  runApp(const MyApp());
}

class MyApp extends StatefulWidget {
  const MyApp({super.key});

  @override
  State<MyApp> createState() => _MyAppState();
}

class _MyAppState extends State<MyApp> {
  ThemeMode _themeMode = ThemeMode.dark;

  void _toggleTheme() {
    setState(() {
      _themeMode = _themeMode == ThemeMode.dark
          ? ThemeMode.light
          : ThemeMode.dark;
    });
  }

  ThemeData _buildTheme(Brightness brightness) {
    final pal = AppPalette(brightness == Brightness.dark);
    final scheme = ColorScheme(
      brightness: brightness,
      primary: pal.brand,
      onPrimary: brightness == Brightness.dark ? AppColors.ink : Colors.white,
      secondary: AppColors.accent,
      onSecondary: AppColors.ink,
      error: AppColors.danger,
      onError: Colors.white,
      surface: pal.surface,
      onSurface: pal.ink,
      outline: pal.line,
    );
    final base = ThemeData(
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: pal.bg,
      useMaterial3: true,
    );
    return base.copyWith(
      textTheme: GoogleFonts.ibmPlexSansArabicTextTheme(base.textTheme).apply(
        bodyColor: pal.ink,
        displayColor: pal.brand,
      ),
      dividerColor: pal.line,
      snackBarTheme: SnackBarThemeData(
        backgroundColor: pal.brand,
        contentTextStyle: AppText.sans(
          size: 14,
          color: brightness == Brightness.dark ? AppColors.ink : Colors.white,
        ),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: pal.surface2,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        hintStyle: AppText.sans(size: 15, color: pal.ink3),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: pal.line, width: 1.5),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: pal.line, width: 1.5),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.accent, width: 1.5),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.accent,
          foregroundColor: AppColors.ink,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: AppText.button(AppColors.ink),
          elevation: 0,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'سفرة',
      builder: (context, child) => SfCurrency(child: child ?? const SizedBox.shrink()),
      debugShowCheckedModeBanner: false,
      theme: _buildTheme(Brightness.light),
      darkTheme: _buildTheme(Brightness.dark),
      themeMode: _themeMode,
      // القوائم الجاهزة (نسخ/لصق، التواريخ...) بالعربي
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: SplashScreen(
          next: MainNavigation(onToggleTheme: _toggleTheme),
        ),
      ),
    );
  }
}