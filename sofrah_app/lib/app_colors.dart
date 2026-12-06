import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  static const Color bg = Color(0xFFFAF5EB);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surface2 = Color(0xFFF0EBE0);
  static const Color soft = Color(0xFFF3ECDD);
  static const Color line = Color(0xFFE6DDCB);
  static const Color ink = Color(0xFF1F1238);
  static const Color ink2 = Color(0xFF4A3D63);
  static const Color ink3 = Color(0xFF5A4E70);
  static const Color brand = Color(0xFF32127A);
  static const Color tint = Color(0xFFEFE7FA);
  static const Color accentInk = Color(0xFF8A4B00);
  static const Color foot = Color(0xFF1A0846);

  static const Color bgDark = Color(0xFF110A22);
  static const Color surfaceDark = Color(0xFF1A1233);
  static const Color surface2Dark = Color(0xFF231945);
  static const Color softDark = Color(0xFF160F2C);
  static const Color lineDark = Color(0xFF33265A);
  static const Color inkDark = Color(0xFFF2EDFB);
  static const Color ink2Dark = Color(0xFFC6BCDB);
  static const Color ink3Dark = Color(0xFFA99DC4);
  static const Color brandDark = Color(0xFFC9B6FF);
  static const Color tintDark = Color(0xFF2B1D5E);
  static const Color accentInkDark = Color(0xFFFFAE4A);
  static const Color footDark = Color(0xFF0A0616);

  static const Color accent = Color(0xFFF28500);
  static const Color accentHover = Color(0xFFFF9A1F);
  static const Color accentOnPurple = Color(0xFFFFB054);
  static const Color eyebrowOnPhoto = Color(0xFFFFD29A);
  static const Color danger = Color(0xFFC2410C);
  static const Color imagePlaceholder = Color(0xFF2B1D5E);
  static const Color drawer = Color(0xF71A0846);

  static const Color primary = brand;
  static const Color lightBackground = bg;
  static const Color lightCard = surface;
  static const Color lightSoftBackground = surface2;
  static const Color textOnPrimary = Color(0xFFFFFFFF);
  static const Color textOnBackground = ink;
  static const Color textOnAccent = ink;
  static const Color darkBackground = bgDark;
  static const Color darkCard = surfaceDark;
  static const Color darkInputField = surface2Dark;
  static const Color darkText = inkDark;
  static const Color darkBorder = lineDark;
}

class AppPalette {
  final bool isDark;

  const AppPalette(this.isDark);

  static AppPalette of(BuildContext context) =>
      AppPalette(Theme.of(context).brightness == Brightness.dark);

  Color get bg => isDark ? AppColors.bgDark : AppColors.bg;
  Color get surface => isDark ? AppColors.surfaceDark : AppColors.surface;
  Color get surface2 => isDark ? AppColors.surface2Dark : AppColors.surface2;
  Color get soft => isDark ? AppColors.softDark : AppColors.soft;
  Color get line => isDark ? AppColors.lineDark : AppColors.line;
  Color get ink => isDark ? AppColors.inkDark : AppColors.ink;
  Color get ink2 => isDark ? AppColors.ink2Dark : AppColors.ink2;
  Color get ink3 => isDark ? AppColors.ink3Dark : AppColors.ink3;
  Color get brand => isDark ? AppColors.brandDark : AppColors.brand;
  Color get tint => isDark ? AppColors.tintDark : AppColors.tint;
  Color get accentInk => isDark ? AppColors.accentInkDark : AppColors.accentInk;
  Color get foot => isDark ? AppColors.footDark : AppColors.foot;
  Color get shadow => isDark
      ? Colors.black.withValues(alpha: 0.55)
      : AppColors.brand.withValues(alpha: 0.22);
}

class AppText {
  static TextStyle sans({
    double size = 14,
    FontWeight weight = FontWeight.w400,
    Color? color,
    double? height,
  }) =>
      GoogleFonts.ibmPlexSansArabic(
        fontSize: size,
        fontWeight: weight,
        color: color,
        height: height,
      );

  static TextStyle mono({
    double size = 12,
    FontWeight weight = FontWeight.w500,
    Color? color,
    double letterSpacing = 0,
    double? height,
  }) =>
      GoogleFonts.ibmPlexMono(
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: letterSpacing,
        height: height,
      );

  static TextStyle h1({Color color = Colors.white}) =>
      sans(size: 28, weight: FontWeight.w600, color: color, height: 1.45);

  static TextStyle h2(Color color) =>
      sans(size: 22, weight: FontWeight.w600, color: color, height: 1.35);

  static TextStyle h3(Color color) =>
      sans(size: 16, weight: FontWeight.w600, color: color, height: 1.5);

  static TextStyle body(Color color) =>
      sans(size: 14, color: color, height: 1.7);

  static TextStyle small(Color color) =>
      sans(size: 13, color: color, height: 1.7);

  static TextStyle eyebrow(Color color) =>
      mono(size: 11, color: color, letterSpacing: 11 * 0.12);

  static TextStyle button(Color color) =>
      sans(size: 15, weight: FontWeight.w700, color: color);
}

const String kLogoUrl =
    'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_auto,q_auto/logo-img.PNG';
