import 'dart:math' as math;
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'image_url.dart';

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
  // رمز الريال الجديد (\u20C1) مو موجود بالخطوط، فيجي من assets/fonts/SfRiyal.ttf
  static TextStyle _riyal(TextStyle s) =>
      s.copyWith(fontFamilyFallback: [...?s.fontFamilyFallback, 'SfRiyal']);

  static TextStyle sans({
    double size = 14,
    FontWeight weight = FontWeight.w400,
    Color? color,
    double? height,
  }) =>
      _riyal(GoogleFonts.ibmPlexSansArabic(
        fontSize: size,
        fontWeight: weight,
        color: color,
        height: height,
      ));

  static TextStyle mono({
    double size = 12,
    FontWeight weight = FontWeight.w500,
    Color? color,
    double letterSpacing = 0,
    double? height,
  }) =>
      _riyal(GoogleFonts.ibmPlexMono(
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: letterSpacing,
        height: height,
      ));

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
    'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_600/logo-img.PNG';

const String kSiteImg = 'https://sofrh.vercel.app/img/';

const LinearGradient kPhotoShade = LinearGradient(
  begin: Alignment.bottomCenter,
  end: Alignment.topCenter,
  stops: [0, 0.62],
  colors: [Color(0xE6100628), Color(0x00100628)],
);

class SfPhoto extends StatelessWidget {
  final String url;
  final Alignment alignment;

  /// مصغرة محفوظة تطلع لين تجهز الكبيرة
  final String thumb;

  const SfPhoto({super.key, required this.url, this.alignment = Alignment.center, this.thumb = ''});

  @override
  Widget build(BuildContext context) {
    final fallback = Container(color: AppColors.imagePlaceholder);
    if (url.isEmpty) return fallback;
    final original = sfThumbOriginal(url);
    return CachedNetworkImage(
      imageUrl: url,
      fit: BoxFit.cover,
      alignment: alignment,
      width: double.infinity,
      height: double.infinity,
      // بدون تأثير ظهور: الصورة المحفوظة تطلع على طول
      fadeInDuration: Duration.zero,
      fadeOutDuration: Duration.zero,
      placeholder: (_, _) => thumb.isEmpty ? fallback : SfPhoto(url: thumb, alignment: alignment),
      errorWidget: (_, _, _) => original == null ? fallback : SfPhoto(url: original, alignment: alignment),
    );
  }
}

class SfPageHero extends StatelessWidget {
  final String image;
  final String thumb;
  final String eyebrow;
  final String title;
  final String subtitle;
  final String? searchHint;
  final ValueChanged<String>? onSearch;
  final Widget? leading;
  final Widget? trailing;
  final bool underNav;

  const SfPageHero({
    super.key,
    required this.image,
    this.thumb = '',
    required this.eyebrow,
    required this.title,
    this.subtitle = '',
    this.searchHint,
    this.onSearch,
    this.leading,
    this.trailing,
    this.underNav = true,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final top = MediaQuery.of(context).padding.top + (underNav ? 104 : 12);

    return Stack(
      children: [
        Positioned.fill(child: SfPhoto(url: sfThumb(image, 1200), thumb: thumb)),
        const Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.bottomCenter,
                end: Alignment.topCenter,
                colors: [Color(0x99280C64), Color(0x40280C64)],
              ),
            ),
          ),
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 80,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [pal.bg.withValues(alpha: 0), pal.bg],
              ),
            ),
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(18, top, 18, 56),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (leading != null) ...[leading!, const SizedBox(height: 16)],
              Text(eyebrow, style: AppText.eyebrow(AppColors.eyebrowOnPhoto)),
              const SizedBox(height: 10),
              Text(
                title,
                style: AppText.h1().copyWith(
                  shadows: const [
                    Shadow(color: Color(0x731E0850), blurRadius: 22, offset: Offset(0, 2)),
                  ],
                ),
              ),
              if (subtitle.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(subtitle, style: AppText.body(Colors.white)),
              ],
              if (onSearch != null) ...[
                const SizedBox(height: 14),
                SfGlassSearch(hint: searchHint ?? 'ابحث…', onChanged: onSearch!),
              ],
              if (trailing != null) ...[const SizedBox(height: 14), trailing!],
            ],
          ),
        ),
      ],
    );
  }
}

class SfGlassSearch extends StatelessWidget {
  final String hint;
  final ValueChanged<String> onChanged;

  const SfGlassSearch({super.key, required this.hint, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    OutlineInputBorder border([Color? c]) => OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: c == null ? BorderSide.none : BorderSide(color: c, width: 2),
        );
    return Container(
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withValues(alpha: 0.38)),
      ),
      child: Row(
        children: [
          Expanded(
            child: SizedBox(
              height: 44,
              child: TextField(
                onChanged: onChanged,
                textInputAction: TextInputAction.search,
                style: AppText.sans(size: 14, color: AppColors.ink),
                decoration: InputDecoration(
                  hintText: hint,
                  hintStyle: AppText.sans(size: 14, color: const Color(0xFF6B5F86)),
                  filled: true,
                  fillColor: Colors.white.withValues(alpha: 0.94),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14),
                  border: border(),
                  enabledBorder: border(),
                  focusedBorder: border(AppColors.accent),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          Container(
            width: 46,
            height: 44,
            decoration: BoxDecoration(
              color: AppColors.accent,
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(Icons.search, color: AppColors.ink, size: 20),
          ),
        ],
      ),
    );
  }
}

class SfFilterChips extends StatelessWidget {
  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelect;

  const SfFilterChips({
    super.key,
    required this.labels,
    required this.selected,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 18),
        itemCount: labels.length,
        separatorBuilder: (_, _) => const SizedBox(width: 10),
        itemBuilder: (context, i) {
          final on = i == selected;
          final bg = on ? (pal.isDark ? AppColors.accent : AppColors.brand) : pal.surface;
          final fg = on ? (pal.isDark ? AppColors.ink : Colors.white) : pal.brand;
          return Semantics(
            button: true,
            selected: on,
            child: Material(
              color: bg,
              shape: StadiumBorder(
                side: BorderSide(color: on ? bg : pal.line, width: 1.5),
              ),
              child: InkWell(
                customBorder: const StadiumBorder(),
                onTap: () => onSelect(i),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  child: Center(
                    child: Text(
                      labels[i],
                      style: AppText.sans(size: 13, weight: FontWeight.w600, color: fg),
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class SfSaveButton extends StatelessWidget {
  final bool saved;
  final VoidCallback onTap;
  final double size;

  const SfSaveButton({super.key, required this.saved, required this.onTap, this.size = 44});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: saved ? 'إزالة من المحفوظات' : 'حفظ',
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.92),
            borderRadius: BorderRadius.circular(12),
            boxShadow: const [
              BoxShadow(color: Color(0x66000000), blurRadius: 16, offset: Offset(0, 6), spreadRadius: -8),
            ],
          ),
          child: Icon(
            saved ? Icons.favorite : Icons.favorite_border,
            size: 20,
            color: saved ? AppColors.accent : AppColors.brand,
          ),
        ),
      ),
    );
  }
}

class SfTag extends StatelessWidget {
  final String text;

  const SfTag(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(color: pal.tint, borderRadius: BorderRadius.circular(8)),
      child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.mono(size: 12, color: pal.brand)),
    );
  }
}

class SfPill extends StatelessWidget {
  final String text;

  const SfPill(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: pal.surface2, borderRadius: BorderRadius.circular(8)),
      child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.sans(size: 12, color: pal.ink2)),
    );
  }
}

class SfSectionTitle extends StatelessWidget {
  final String number;
  final String title;
  final String? count;

  const SfSectionTitle({super.key, required this.number, required this.title, this.count});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(number, style: AppText.eyebrow(pal.accentInk)),
        const SizedBox(height: 6),
        Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          children: [
            Flexible(child: Text(title, style: AppText.h2(pal.brand))),
            if (count != null) ...[
              const SizedBox(width: 8),
              Text(count!, style: AppText.mono(size: 13, color: pal.ink3)),
            ],
          ],
        ),
      ],
    );
  }
}

class SfMessage extends StatelessWidget {
  final String text;
  final bool loading;

  const SfMessage(this.text, {super.key, this.loading = false});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 18),
      child: Column(
        children: [
          if (loading) ...[
            const SizedBox(
              width: 26,
              height: 26,
              child: CircularProgressIndicator(strokeWidth: 2.5, color: AppColors.accent),
            ),
            const SizedBox(height: 14),
          ],
          Text(text, textAlign: TextAlign.center, style: AppText.body(pal.ink3)),
        ],
      ),
    );
  }
}

class SfBackButton extends StatelessWidget {
  const SfBackButton({super.key});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: 'رجوع',
      child: Material(
        color: Colors.white.withValues(alpha: 0.18),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: BorderSide(color: Colors.white.withValues(alpha: 0.38)),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(10),
          onTap: () => Navigator.maybePop(context),
          child: const SizedBox(
            width: 44,
            height: 44,
            child: Icon(Icons.arrow_forward, color: Colors.white, size: 20),
          ),
        ),
      ),
    );
  }
}

Future<T?> showSfSheet<T>(BuildContext context, Widget Function(BuildContext) builder) {
  final pal = AppPalette.of(context);
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: pal.surface,
    barrierColor: const Color(0x99100628),
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    builder: (ctx) => Directionality(
      textDirection: TextDirection.rtl,
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.85,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        builder: (ctx, controller) => ListView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 16),
                decoration: BoxDecoration(color: pal.line, borderRadius: BorderRadius.circular(2)),
              ),
            ),
            builder(ctx),
          ],
        ),
      ),
    ),
  );
}

class SfField extends StatelessWidget {
  final String label;
  final TextEditingController controller;
  final TextInputType? keyboardType;
  final bool obscure;
  final VoidCallback? onToggleObscure;
  final String? hint;

  const SfField({
    super.key,
    required this.label,
    required this.controller,
    this.keyboardType,
    this.obscure = false,
    this.onToggleObscure,
    this.hint,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: AppText.sans(size: 13, weight: FontWeight.w600, color: pal.ink2)),
        const SizedBox(height: 6),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          obscureText: obscure,
          style: AppText.sans(size: 15, color: pal.ink),
          decoration: InputDecoration(
            hintText: hint,
            suffixIcon: onToggleObscure == null
                ? null
                : IconButton(
                    tooltip: obscure ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور',
                    icon: Icon(
                      obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                      color: pal.ink3,
                    ),
                    onPressed: onToggleObscure,
                  ),
          ),
        ),
      ],
    );
  }
}

class SfAuthLayout extends StatelessWidget {
  final String eyebrow;
  final String title;
  final String subtitle;
  final List<Widget> children;

  const SfAuthLayout({
    super.key,
    required this.eyebrow,
    required this.title,
    required this.subtitle,
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return ListView(
      padding: EdgeInsets.zero,
      children: [
        SfPageHero(
          image: '${kSiteImg}Anse%20Royale%20Seychelles.jpg',
          underNav: false,
          eyebrow: eyebrow,
          title: title,
          subtitle: subtitle,
          leading: Row(
            children: [
              const SfBackButton(),
              const Spacer(),
              Image(image: CachedNetworkImageProvider(kLogoUrl), height: 40),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 0, 18, 36),
          child: Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: pal.surface,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: pal.line),
              boxShadow: [
                BoxShadow(color: pal.shadow, blurRadius: 60, offset: const Offset(0, 30), spreadRadius: -40),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: children,
            ),
          ),
        ),
      ],
    );
  }
}

class SfPrimaryButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;

  const SfPrimaryButton({super.key, required this.label, this.onPressed});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 48,
      child: ElevatedButton(onPressed: onPressed, child: Text(label)),
    );
  }
}

// ───────── إشعار سفرة: شريط تعبره طيارة وتكشف الكلام وراها (مثل الموقع) ─────────

enum SfToastType { success, info, error }

class SfToast {
  static OverlayEntry? _entry;

  static final _symbols = RegExp(
      r'[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]',
      unicode: true);

  static void show(BuildContext context, String message, {SfToastType type = SfToastType.info}) =>
      showOn(Overlay.of(context, rootOverlay: true), message, type: type);

  /// لو الشاشة بتنقفل قبل الإشعار: خذ الـ Overlay قبلها ونادِ هذي
  static void showOn(OverlayState overlay, String message, {SfToastType type = SfToastType.info}) {
    hide();
    final text = message.replaceAll(_symbols, '').replaceAll(RegExp(r'\s+'), ' ').trim();
    late final OverlayEntry entry;
    entry = OverlayEntry(
      builder: (_) => _SfToastBar(
        text: text,
        type: type,
        onDone: () {
          if (_entry == entry) hide();
        },
      ),
    );
    _entry = entry;
    overlay.insert(entry);
  }

  static void hide() {
    _entry?.remove();
    _entry = null;
  }
}

class _SfToastBar extends StatefulWidget {
  final String text;
  final SfToastType type;
  final VoidCallback onDone;

  const _SfToastBar({required this.text, required this.type, required this.onDone});

  @override
  State<_SfToastBar> createState() => _SfToastBarState();
}

class _SfToastBarState extends State<_SfToastBar> with SingleTickerProviderStateMixin {
  late final int _life = widget.type == SfToastType.error ? 4200 : 3200;
  late final AnimationController _c =
      AnimationController(vsync: this, duration: Duration(milliseconds: _life + 300));

  @override
  void initState() {
    super.initState();
    _c.forward().whenComplete(() {
      if (mounted) widget.onDone();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  double _part(double fromMs, double toMs, [Curve curve = Curves.linear]) {
    final ms = _c.value * (_life + 300);
    return curve.transform(((ms - fromMs) / (toMs - fromMs)).clamp(0.0, 1.0));
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final still = MediaQuery.of(context).disableAnimations;
    final accent = switch (widget.type) {
      SfToastType.success => const Color(0xFF2F9E62),
      SfToastType.error => AppColors.danger,
      SfToastType.info => AppColors.accent,
    };
    return Positioned(
      top: MediaQuery.of(context).padding.top + 12,
      left: 16,
      right: 16,
      child: Directionality(
        textDirection: TextDirection.rtl,
        child: Semantics(
          liveRegion: true,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 480),
              // ما يمنع الضغط على الأزرار اللي تحته
              child: IgnorePointer(
                child: AnimatedBuilder(
                  animation: _c,
                  builder: (context, child) {
                    final enter = still ? 1.0 : _part(0, 380, Curves.easeOutCubic);
                    final leave = _part(_life.toDouble(), _life + 300.0, Curves.easeIn);
                    final fly = still ? 1.0 : _part(320, 1270, Curves.easeInOut);
                    final fuel = _part(1300, _life.toDouble());
                    return Opacity(
                      opacity: (enter * (1 - leave)).clamp(0.0, 1.0),
                      child: Transform.translate(
                        offset: Offset(0, -14 * (1 - enter) - 10 * leave),
                        child: ClipRect(
                          clipper: _CenterReveal(enter),
                          child: _bar(pal, accent, fly, fuel, still),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _bar(AppPalette pal, Color accent, double fly, double fuel, bool still) {
    return Material(
      color: pal.surface,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: pal.line),
      ),
      child: LayoutBuilder(builder: (context, box) {
        final w = box.maxWidth;
        return Stack(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(22, 14, 22, 17),
              child: SizedBox(
                width: double.infinity,
                child: ClipRect(
                  clipper: _RightReveal(fly),
                  child: Text(
                    widget.text,
                    style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.ink, height: 1.6),
                  ),
                ),
              ),
            ),
            if (!still && fly < 1)
              Positioned(
                right: 12 + (w - 46) * fly,
                top: 0,
                bottom: 3,
                child: Opacity(
                  opacity: fly < 0.08 ? fly / 0.08 : (fly > 0.92 ? (1 - fly) / 0.08 : 1),
                  child: Transform.translate(
                    offset: Offset(0, -4 * math.sin(fly * math.pi)),
                    child: Transform.rotate(
                      angle: -math.pi / 2,
                      child: Icon(Icons.flight, size: 22, color: accent),
                    ),
                  ),
                ),
              ),
            // الخط: ترسمه الطيارة من اليمين، وبعدها ينقص كعدّاد
            Positioned(
              bottom: 0,
              right: fuel > 0 ? null : 0,
              left: fuel > 0 ? 0 : null,
              width: w * (fuel > 0 ? 1 - fuel : fly),
              height: 3,
              child: ColoredBox(color: accent),
            ),
          ],
        );
      }),
    );
  }
}

class _CenterReveal extends CustomClipper<Rect> {
  final double t;
  const _CenterReveal(this.t);

  @override
  Rect getClip(Size s) => Rect.fromCenter(center: s.center(Offset.zero), width: s.width * t, height: s.height);

  @override
  bool shouldReclip(_CenterReveal old) => old.t != t;
}

class _RightReveal extends CustomClipper<Rect> {
  final double t;
  const _RightReveal(this.t);

  @override
  Rect getClip(Size s) => Rect.fromLTRB(s.width * (1 - t), 0, s.width, s.height);

  @override
  bool shouldReclip(_RightReveal old) => old.t != t;
}

// ───────── علامة الحفظ: فاضية بحد برتقالي، وتتعبّى لما تنحفظ ─────────

class SfBookmark extends StatelessWidget {
  final bool saved;
  final VoidCallback? onTap;

  const SfBookmark({super.key, required this.saved, this.onTap});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Semantics(
      button: true,
      toggled: saved,
      label: saved ? 'محفوظ، اضغط عشان تشيله' : 'احفظ',
      child: Material(
        color: pal.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: AppColors.accent, width: 1.5),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: SizedBox(
            width: 44,
            height: 44,
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 260),
              switchInCurve: Curves.easeOutBack,
              transitionBuilder: (child, a) => ScaleTransition(scale: a, child: child),
              child: Icon(
                saved ? Icons.bookmark : Icons.bookmark_border,
                key: ValueKey(saved),
                size: 24,
                color: AppColors.accent,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// سطر فوق صورة الصفحة: زر رجوع (لو الصفحة برا التبويبات، لأن شريط التطبيق مو موجود) + زر على الطرف
class SfHeroBar extends StatelessWidget {
  final Widget? trailing;

  const SfHeroBar({super.key, this.trailing});

  /// الصفحة مفتوحة فوق التطبيق كامل (من الملف الشخصي أو خطة الذكاء الاصطناعي)
  static bool isStandalone(BuildContext context) =>
      Navigator.of(context) == Navigator.of(context, rootNavigator: true);

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      if (isStandalone(context)) const SfBackButton(),
      const Spacer(),
      ?trailing,
    ]);
  }
}

/// زر "ابدأ خطتك": لما تضغطه الطيارة تقلع وبعدها تنفتح خطتي
class SfTakeoffButton extends StatefulWidget {
  final String label;
  final VoidCallback onTap;

  const SfTakeoffButton({super.key, required this.label, required this.onTap});

  @override
  State<SfTakeoffButton> createState() => _SfTakeoffButtonState();
}

class _SfTakeoffButtonState extends State<SfTakeoffButton> with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  bool _down = false;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  Future<void> _go() async {
    if (_c.isAnimating) return;
    if (!MediaQuery.of(context).disableAnimations) await _c.forward(from: 0);
    if (!mounted) return;
    widget.onTap();
    _c.value = 0;
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedScale(
      scale: _down ? 0.97 : 1,
      duration: const Duration(milliseconds: 120),
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: AppColors.accent.withValues(alpha: 0.45),
              blurRadius: 26,
              spreadRadius: -8,
              offset: const Offset(0, 12),
            ),
          ],
        ),
        child: Material(
          color: _down ? AppColors.accentHover : AppColors.accent,
          borderRadius: BorderRadius.circular(16),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: _go,
            onHighlightChanged: (v) => setState(() => _down = v),
            child: Padding(
              padding: const EdgeInsetsDirectional.fromSTEB(22, 8, 8, 8),
              child: Row(children: [
                Expanded(
                  child: Text(widget.label, style: AppText.sans(size: 18, weight: FontWeight.w700, color: AppColors.ink)),
                ),
                Container(
                  width: 64,
                  height: 42,
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(color: AppColors.ink, borderRadius: BorderRadius.circular(11)),
                  child: AnimatedBuilder(
                    animation: _c,
                    builder: (_, child) => Transform.translate(
                      offset: Offset(-60 * Curves.easeIn.transform(_c.value), 0),
                      child: child,
                    ),
                    child: Transform.rotate(
                      angle: -math.pi / 2,
                      child: const Icon(Icons.flight, size: 22, color: AppColors.accent),
                    ),
                  ),
                ),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

// ───────── العملة: ريال ↔ دولار (مثل زر الموقع) ─────────
// الأسعار مكتوبة نص بالريال، فنحوّل الأرقام اللي جنبها كلمة ريال. الدولار مربوط: 1 دولار = 3.75 ريال

class SfCurrency extends InheritedNotifier<ValueNotifier<bool>> {
  static final ValueNotifier<bool> usd = ValueNotifier(false);
  static const _key = 'currency';

  SfCurrency({super.key, required super.child}) : super(notifier: usd);

  static Future<void> restore() async {
    try {
      usd.value = (await SharedPreferences.getInstance()).getString(_key) == 'USD';
    } catch (_) {}
  }

  static Future<void> toggle() async {
    usd.value = !usd.value;
    try {
      await (await SharedPreferences.getInstance()).setString(_key, usd.value ? 'USD' : 'SAR');
    } catch (_) {}
  }

  static const _num = r'[0-9\u0660-\u0669][0-9\u0660-\u0669,\u066C.]*\+?';
  static final _numRe = RegExp(_num);
  static final _priceRe = RegExp(
      '($_num(?:\\s*(?:[\u2013\u2014-]|إلى|الى|لـ)\\s*$_num)*)\\s*'
      '(?:ريال(?:ات|اً|ًا)?(?:\\s*سعودي[اةًً]*)?|\uFDFC|\u20C1|ر\\.س|SAR)');

  static String _toUsd(String t) {
    final digits = t
        .split('')
        .map((c) => c.codeUnitAt(0) >= 0x0660 && c.codeUnitAt(0) <= 0x0669 ? '${c.codeUnitAt(0) - 0x0660}' : c)
        .join()
        .replaceAll(RegExp(r'[,\u066C+]'), '');
    final n = double.tryParse(digits);
    if (n == null) return t;
    final v = n / 3.75;
    final s = v < 10
        ? v.toStringAsFixed(1).replaceFirst(RegExp(r'\.0$'), '')
        : v.round().toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+$)'), (_) => ',');
    return t.endsWith('+') ? '$s+' : s;
  }

  static String convert(String text) => text.replaceAllMapped(
        _priceRe,
        (m) => '${m[1]!.replaceAllMapped(_numRe, (n) => _toUsd(n[0]!))} \$',
      );
}

/// السعر بالعملة اللي اختارها المستخدم. أي واجهة تناديها تتحدث لحالها لما يبدّل العملة.
String sfMoney(BuildContext context, String text) {
  final on = context.dependOnInheritedWidgetOfExactType<SfCurrency>()?.notifier?.value ?? false;
  return on ? SfCurrency.convert(text) : text;
}

// ===== أيقونات سفرة (نفس plan.html و profile.html): شكل بلون النص + نقطة الشعار البرتقالية، على شبكة 48 =====
const _sfIconPaths = {
  'youth': ['M11 22C11 17.5 13.3 13.5 16.8 11.2Q16.8 11.1 16.8 11V9.5Q16.8 6.5 18.9 4.4Q21 2.3 24 2.3Q27 2.3 29.1 4.4Q31.2 6.5 31.2 9.5V11Q31.2 11.1 31.2 11.2C34.7 13.5 37 17.5 37 22V38C37 40.8 34.8 43 32 43H16C13.2 43 11 40.8 11 38ZM19.5 27.5C17.8 27.5 16.5 28.8 16.5 30.5V35.5C16.5 37.2 17.8 38.5 19.5 38.5H28.5C30.2 38.5 31.5 37.2 31.5 35.5V30.5C31.5 28.8 30.2 27.5 28.5 27.5ZM7 26C8.1 26 9 26.9 9 28V36.5C9 37.6 8.1 38.5 7 38.5C5.9 38.5 5 37.6 5 36.5V28C5 26.9 5.9 26 7 26ZM41 26C42.1 26 43 26.9 43 28V36.5C43 37.6 42.1 38.5 41 38.5C39.9 38.5 39 37.6 39 36.5V28C39 26.9 39.9 26 41 26ZM18.5 19.2Q18 19.2 17.6 19.6Q17.2 20 17.2 20.5Q17.2 21 17.6 21.4Q18 21.8 18.5 21.8H29.5Q30 21.8 30.4 21.4Q30.8 21 30.8 20.5Q30.8 20 30.4 19.6Q30 19.2 29.5 19.2ZM27.8 9.6V9.5Q27.8 5.7 24 5.7Q20.2 5.7 20.2 9.5V9.6C21.4 9.2 22.7 9 24 9C25.3 9 26.6 9.2 27.8 9.6Z', 'M24 29 28 33 24 37 20 33 24 29Z'],
  'family': ['M3.5 41V33.5C3.5 28.3 7.8 24 13 24C14.8 24 16.6 24.5 18 25.4C17.6 26.4 17.3 27.4 17.3 28.5C17.3 30 17.8 31.4 18.7 32.5C15.9 34.3 14 37.4 14 41V43H5.5C4.4 43 3.5 42.1 3.5 41ZM34 43V41C34 37.4 32.1 34.3 29.3 32.5C30.2 31.4 30.7 30 30.7 28.5C30.7 27.4 30.4 26.4 30 25.4C31.4 24.5 33.2 24 35 24C40.2 24 44.5 28.3 44.5 33.5V41C44.5 42.1 43.6 43 42.5 43ZM16.5 43V41C16.5 36.9 19.9 33.5 24 33.5C28.1 33.5 31.5 36.9 31.5 41V43ZM7.4 16.5C7.4 13.4 9.9 10.9 13 10.9C16.1 10.9 18.6 13.4 18.6 16.5C18.6 19.6 16.1 22.1 13 22.1C9.9 22.1 7.4 19.6 7.4 16.5ZM29.4 16.5C29.4 13.4 31.9 10.9 35 10.9C38.1 10.9 40.6 13.4 40.6 16.5C40.6 19.6 38.1 22.1 35 22.1C31.9 22.1 29.4 19.6 29.4 16.5ZM19.8 28.5C19.8 26.2 21.7 24.3 24 24.3C26.3 24.3 28.2 26.2 28.2 28.5C28.2 30.8 26.3 32.7 24 32.7C21.7 32.7 19.8 30.8 19.8 28.5Z', 'M24 3.6 28.4 8 24 12.4 19.6 8 24 3.6Z'],
  'honeymoon': ['M5 30C5 23.1 10.6 17.5 17.5 17.5C19.3 17.5 20.9 17.9 22.5 18.5C21.6 19.3 20.7 20.1 20 21V22.2C19.2 21.9 18.4 21.8 17.5 21.8C13 21.8 9.3 25.5 9.3 30C9.3 34.5 13 38.2 17.5 38.2C22 38.2 25.7 34.5 25.7 30C25.7 29.3 25.6 28.6 25.4 27.9C25.9 26.6 26.8 25.4 28 24.6V23.2C29.3 25.2 30 27.5 30 30C30 36.9 24.4 42.5 17.5 42.5C10.6 42.5 5 36.9 5 30ZM19 30C19 23.1 24.6 17.5 31.5 17.5C38.4 17.5 44 23.1 44 30C44 36.9 38.4 42.5 31.5 42.5C29.7 42.5 28.1 42.1 26.5 41.5C27.4 40.7 28.3 39.9 29 39V37.8C29.8 38.1 30.6 38.2 31.5 38.2C36 38.2 39.7 34.5 39.7 30C39.7 25.5 36 21.8 31.5 21.8C27 21.8 23.3 25.5 23.3 30C23.3 30.7 23.4 31.4 23.6 32.1C23 33.7 21.9 35 20.4 35.7C19.5 34 19 32.1 19 30Z', 'M17.5 4.6 23.5 10.6 17.5 16.6 11.5 10.6 17.5 4.6Z'],
  'beaches': ['M25.6 36.3 25.2 35C33.1 35 40 37.5 44 43C44 43.6 43.6 44 43 44H5C4.4 44 4 43.6 4 43C9.2 37.4 15.8 35.5 22 35.1L22.4 36.4Q23.7 36.3 25 36.3Q25.3 36.3 25.6 36.3ZM4.8 28.9C2.3 21.2 6 12.8 13.3 9.5Q11.3 17.9 14.3 27.3L7.1 29.7C6.3 30 5.3 29.7 4.8 28.9ZM26.6 23.3Q23.4 13.9 16.9 8.3C24.8 6.7 32.7 11.3 35.2 19.1C35.2 20 34.6 20.8 33.7 21ZM16.2 26.7Q13.3 17.6 15.3 9.6Q21.6 14.9 24.7 23.9L21.7 24.9Q21.7 24.9 21.8 24.9Q22 25.2 22 25.4L24.7 33.7Q23.1 33.7 21.6 33.8L19.2 26.4Q19.1 26.1 19.1 25.8Q19.1 25.8 19.1 25.8Z', 'M39.5 6.8 44.7 12 39.5 17.2 34.3 12 39.5 6.8Z'],
  'sea': ['M4.1 34.1C5.7 17.3 14.5 7.5 27 7.5C37 7.5 43.5 14 44 23C40.5 18.5 35.5 17.5 32 19.5C28 22 28.5 27.5 32 30.5C35.5 33.3 40 33.8 44 33V36.2Q37.8 34.8 31.5 37.3Q31.5 37.3 31.4 37.3Q24 41 16.7 35.9Q10.3 31.4 4.1 34.1ZM44 38.9V41C44 42.7 42.7 44 41 44H7C5.3 44 4 42.7 4 41V37Q9.5 34.1 15.3 38.1Q23.8 44 32.5 39.7Q38.3 37.4 44 38.9Z', 'M39 22.6 43 26.6 39 30.6 35 26.6 39 22.6Z'],
  'safari': ['M4 20C5 12.5 13 7.5 22 7.5C31 7.5 36.5 11 38 16.5C39 20 37 21.5 34 21.5H30.9Q26.2 27 24.4 31.2Q23.6 33.1 23.2 35.3V40.8H41Q41.3 40.8 41.7 40.9Q42 41.1 42.2 41.3Q42.4 41.5 42.6 41.8Q42.7 42.2 42.7 42.5Q42.7 42.8 42.6 43.2Q42.4 43.5 42.2 43.7Q42 43.9 41.7 44.1Q41.3 44.2 41 44.2H7Q6.7 44.2 6.3 44.1Q6 43.9 5.8 43.7Q5.6 43.5 5.4 43.2Q5.3 42.8 5.3 42.5Q5.3 42.2 5.4 41.8Q5.6 41.5 5.8 41.3Q6 41.1 6.3 40.9Q6.7 40.8 7 40.8H18.8V34.4Q18.5 32.6 17.9 31.1Q16.2 26.7 11.1 21.5H7C5 21.5 3.8 21.2 4 20ZM26.5 21.5H15.7Q19.5 25.9 21.1 29.9Q21.1 30 21.2 30.1Q21.2 30 21.3 29.8Q22.9 26.1 26.5 21.5Z', 'M38.5 25.5 43.5 30.5 38.5 35.5 33.5 30.5 38.5 25.5Z'],
  'mountains': ['M2.6 38 7.8 28.7 12.1 26.9 15.9 30.5Q16.3 30.9 16.8 30.9Q17.3 30.9 17.7 30.5L21.5 26.9L25.7 28.5L31 38C32 40 30.8 42 28.6 42H5C2.8 42 1.6 40 2.6 38ZM33.2 42Q34.6 39.6 33.2 36.9Q33.2 36.8 33.2 36.8L27.6 26.9L31 21.6C32 20 34 20 35 21.6L45.4 38.4C46.5 40.2 45.3 42 43.2 42ZM9.9 25 14.6 16.6C15.6 14.8 18 14.8 19 16.6L23.7 25L21.7 24.2Q20.9 23.9 20.3 24.5L16.8 27.8L13.3 24.5Q12.7 23.9 11.9 24.2Z', 'M33 5.4 38.2 10.6 33 15.8 27.8 10.6 33 5.4Z'],
  'amusement': ['M16.9 30.7C17.2 31 17.6 31.2 18 31.4L20.1 26.1L22.7 28.7L22.6 29C20.9 29.4 19.6 30.4 18.8 31.8C18.3 32.7 18 33.7 18 34.8C18 34.9 18 35.1 18 35.2L18 35.2C18.1 36.3 18.4 37.3 19 38.1L17.9 40.9H30.1L29 38.1C29.6 37.3 29.9 36.3 30 35.2C30 35.1 30 34.9 30 34.8C30 33.7 29.7 32.8 29.2 31.9C29.2 31.9 29.2 31.9 29.2 31.8C28.4 30.4 27.1 29.4 25.4 29L25.3 28.7L27.9 26.1L30 31.4C30.4 31.2 30.8 31 31.1 30.7C31.7 31.8 32.6 32.6 33.7 33.1C32.9 33.7 32.1 34.2 31.3 34.6L33.7 40.9H38Q38.3 40.9 38.7 41Q39 41.2 39.2 41.4Q39.4 41.6 39.6 41.9Q39.7 42.3 39.7 42.6Q39.7 42.9 39.6 43.3Q39.4 43.6 39.2 43.8Q39 44 38.7 44.2Q38.3 44.3 38 44.3H10Q9.7 44.3 9.3 44.2Q9 44 8.8 43.8Q8.6 43.6 8.4 43.3Q8.3 42.9 8.3 42.6Q8.3 42.3 8.4 41.9Q8.6 41.6 8.8 41.4Q9 41.2 9.3 41Q9.7 40.9 10 40.9H14.3L16.7 34.6C15.9 34.2 15.1 33.7 14.3 33.1C15.4 32.6 16.3 31.8 16.9 30.7ZM32.3 27.7C32.3 25.5 34.1 23.7 36.3 23.7C38.5 23.7 40.3 25.5 40.3 27.7C40.3 29.9 38.5 31.7 36.3 31.7C34.1 31.7 32.3 29.9 32.3 27.7ZM20 34.8C20 32.6 21.8 30.8 24 30.8C26.2 30.8 28 32.6 28 34.8C28 37 26.2 38.8 24 38.8C21.8 38.8 20 37 20 34.8ZM32.3 13.5C32.3 11.3 34.1 9.5 36.3 9.5C38.5 9.5 40.3 11.3 40.3 13.5C40.3 15.7 38.5 17.5 36.3 17.5C34.1 17.5 32.3 15.7 32.3 13.5ZM7.7 13.5C7.7 11.3 9.5 9.5 11.7 9.5C13.9 9.5 15.7 11.3 15.7 13.5C15.7 15.7 13.9 17.5 11.7 17.5C9.5 17.5 7.7 15.7 7.7 13.5ZM7.7 27.7C7.7 25.5 9.5 23.7 11.7 23.7C13.9 23.7 15.7 25.5 15.7 27.7C15.7 29.9 13.9 31.7 11.7 31.7C9.5 31.7 7.7 29.9 7.7 27.7ZM20 6.4C20 4.2 21.8 2.4 24 2.4C26.2 2.4 28 4.2 28 6.4C28 8.6 26.2 10.4 24 10.4C21.8 10.4 20 8.6 20 6.4ZM30 6C31.3 6.5 32.6 7.2 33.7 8.1C32.6 8.6 31.7 9.4 31.1 10.5C30.5 10 29.9 9.7 29.2 9.4C29.7 8.5 30 7.5 30 6.4C30 6.3 30 6.1 30 6ZM14.3 8.1C15.4 7.2 16.7 6.5 18 6C18 6.1 18 6.3 18 6.4C18 7.5 18.3 8.5 18.8 9.4C18.1 9.7 17.5 10 16.9 10.5C16.3 9.4 15.4 8.6 14.3 8.1ZM8.2 20.6C8.2 19.9 8.2 19.2 8.3 18.5C9.3 19.1 10.4 19.5 11.6 19.5C11.6 19.9 11.6 20.2 11.6 20.6C11.6 21 11.6 21.3 11.6 21.7C10.4 21.7 9.3 22.1 8.3 22.7C8.2 22 8.2 21.3 8.2 20.6ZM39.7 18.5C39.8 19.2 39.8 19.9 39.8 20.6C39.8 21.3 39.8 22 39.7 22.7C38.7 22.1 37.6 21.7 36.4 21.7C36.4 21.3 36.4 21 36.4 20.6C36.4 20.2 36.4 19.9 36.4 19.5C37.6 19.5 38.7 19.1 39.7 18.5Z', 'M24 14 30.6 20.6 24 27.2 17.4 20.6 24 14Z'],
  'resorts': ['M3.5 21.5C12 19 19 13.5 22.2 6.4C22.9 4.8 25.1 4.8 25.8 6.4C29 13.5 36 19 44.5 21.5C46 22.2 45.6 24.4 44 24.4H4C2.4 24.4 2 22.2 3.5 21.5ZM4.1 41.3Q9.3 37.2 15.3 41.2Q19.6 43.9 23.1 41.3Q28.3 37.2 34.3 41.2Q38.6 43.9 42.2 41.3Q42.4 41.1 42.7 41Q42.9 41 43.2 41Q43.5 41.1 43.7 41.2Q44 41.3 44.1 41.6Q44.3 41.8 44.4 42.1Q44.4 42.3 44.4 42.6Q44.3 42.9 44.2 43.1Q44.1 43.4 43.8 43.5Q38.7 47.3 32.8 43.6Q32.7 43.6 32.7 43.6Q28.4 40.6 24.9 43.5Q24.9 43.5 24.8 43.5Q19.7 47.3 13.8 43.6Q13.7 43.6 13.7 43.6Q9.4 40.6 5.9 43.5Q5.7 43.7 5.4 43.7Q5.1 43.8 4.8 43.8Q4.6 43.8 4.3 43.6Q4.1 43.5 3.9 43.3Q3.7 43.1 3.7 42.8Q3.6 42.5 3.6 42.2Q3.6 42 3.8 41.7Q3.9 41.5 4.1 41.3ZM10 26.8H22L17.8 31L23.3 36.5H15.2V38Q15.2 38.3 15.1 38.7Q14.9 39 14.7 39.2Q14.5 39.4 14.2 39.6Q13.8 39.7 13.5 39.7Q13.2 39.7 12.8 39.6Q12.5 39.4 12.3 39.2Q12.1 39 11.9 38.7Q11.8 38.3 11.8 38V36.5H10ZM24.7 36.5 30.2 31 26 26.8H38V36.5H36.2V38Q36.2 38.3 36.1 38.7Q35.9 39 35.7 39.2Q35.5 39.4 35.2 39.6Q34.8 39.7 34.5 39.7Q34.2 39.7 33.8 39.6Q33.5 39.4 33.3 39.2Q33.1 39 32.9 38.7Q32.8 38.3 32.8 38V36.5Z', 'M24 27 28 31 24 35 20 31 24 27Z'],
  'museums': ['M22.3 5.6C23.4 5 24.6 5 25.7 5.6L42.4 15.2C44.4 16.4 43.6 19.4 41.2 19.4H6.8C4.4 19.4 3.6 16.4 5.6 15.2ZM6.5 38H41.5C42.6 38 43.5 38.9 43.5 40V41.4C43.5 42.5 42.6 43.4 41.5 43.4H6.5C5.4 43.4 4.5 42.5 4.5 41.4V40C4.5 38.9 5.4 38 6.5 38ZM36.2 22.2H38.6C39.4 22.2 40 22.8 40 23.6V33.8C40 34.6 39.4 35.2 38.6 35.2H36.2C35.4 35.2 34.8 34.6 34.8 33.8V23.6C34.8 22.8 35.4 22.2 36.2 22.2ZM18.3 22.2H20.7C21.5 22.2 22.1 22.8 22.1 23.6V33.8C22.1 34.6 21.5 35.2 20.7 35.2H18.3C17.5 35.2 16.9 34.6 16.9 33.8V23.6C16.9 22.8 17.5 22.2 18.3 22.2ZM27.3 22.2H29.7C30.5 22.2 31.1 22.8 31.1 23.6V33.8C31.1 34.6 30.5 35.2 29.7 35.2H27.3C26.5 35.2 25.9 34.6 25.9 33.8V23.6C25.9 22.8 26.5 22.2 27.3 22.2ZM9.4 22.2H11.8C12.6 22.2 13.2 22.8 13.2 23.6V33.8C13.2 34.6 12.6 35.2 11.8 35.2H9.4C8.6 35.2 8 34.6 8 33.8V23.6C8 22.8 8.6 22.2 9.4 22.2ZM24 7.8 18.8 13 24 18.2 29.2 13Z', 'M24 9.6 27.4 13 24 16.4 20.6 13 24 9.6Z'],
  'landmarks': ['M24 3.6C32.1 3.6 38.6 10.1 38.6 18.2C38.6 27 30 33.5 25.6 38.6C24.7 39.6 23.3 39.6 22.4 38.6C18 33.5 9.4 27 9.4 18.2C9.4 10.1 15.9 3.6 24 3.6ZM24 9.6 15.6 18 24 26.4 32.4 18ZM13.8 39.8Q11.7 40.2 10.5 40.8Q10.2 41 10 41.1Q10.4 41.4 13.1 42Q17.3 42.8 24 42.8Q30.7 42.8 34.9 42Q37.6 41.4 38 41.1Q37.8 41 37.5 40.8Q36.3 40.2 34.2 39.8Q34 39.7 33.7 39.6Q33.5 39.4 33.3 39.2Q33.2 38.9 33.1 38.7Q33.1 38.4 33.1 38.1Q33.2 37.9 33.3 37.6Q33.5 37.4 33.7 37.2Q34 37.1 34.2 37Q34.5 37 34.8 37Q40.9 38.3 40.9 41Q40.9 45.6 24 45.6Q7.1 45.6 7.1 41Q7.1 38.3 13.2 37Q13.5 37 13.8 37Q14 37.1 14.3 37.2Q14.5 37.4 14.7 37.6Q14.8 37.9 14.9 38.1Q14.9 38.4 14.9 38.7Q14.8 38.9 14.7 39.2Q14.5 39.4 14.3 39.6Q14 39.7 13.8 39.8Z', 'M24 12.4 29.6 18 24 23.6 18.4 18 24 12.4Z'],
  'all': ['M12.6 15.4 21.2 24 12.6 32.6 4 24ZM24 26.8 32.6 35.4 24 44 15.4 35.4ZM35.4 15.4 44 24 35.4 32.6 26.8 24Z', 'M24 4 32.6 12.6 24 21.2 15.4 12.6 24 4Z'],
  'random': ['M8.8 16.9 22.5 14.5C26.1 13.9 29.5 16.2 30.1 19.8L32.5 33.5C33.1 37.1 30.8 40.5 27.2 41.1L13.5 43.5C9.9 44.1 6.5 41.8 5.9 38.2L3.5 24.5C2.9 20.9 5.2 17.5 8.8 16.9ZM32.1 3.5 41.7 6.3C44.6 7.1 46.3 10.2 45.5 13.1L42.7 22.7C41.9 25.6 38.8 27.3 35.9 26.5L34 25.9L33.1 20.9L34 21.8L40.8 15L34 8.2L29.2 13C27.7 12 26 11.4 24.1 11.5L25.3 7.3C26.1 4.4 29.2 2.7 32.1 3.5ZM10 36.5C10 38 11.2 39.2 12.7 39.2C14.2 39.2 15.4 38 15.4 36.5C15.4 35 14.2 33.8 12.7 33.8C11.2 33.8 10 35 10 36.5ZM7.8 23.7C7.8 25.2 9 26.4 10.5 26.4C12 26.4 13.2 25.2 13.2 23.7C13.2 22.2 12 21 10.5 21C9 21 7.8 22.2 7.8 23.7ZM15.3 29C15.3 30.5 16.5 31.7 18 31.7C19.5 31.7 20.7 30.5 20.7 29C20.7 27.5 19.5 26.3 18 26.3C16.5 26.3 15.3 27.5 15.3 29ZM20.6 21.5C20.6 23 21.8 24.2 23.3 24.2C24.8 24.2 26 23 26 21.5C26 20 24.8 18.8 23.3 18.8C21.8 18.8 20.6 20 20.6 21.5ZM22.8 34.3C22.8 35.8 24 37 25.5 37C27 37 28.2 35.8 28.2 34.3C28.2 32.8 27 31.6 25.5 31.6C24 31.6 22.8 32.8 22.8 34.3Z', 'M34 10.8 38.2 15 34 19.2 29.8 15 34 10.8Z'],
  // الملف الشخصي والإعدادات
  'plans': ['M39.2 8.8C40.8 10.4 39.8 13.6 37.3 16.1L31.3 22.1L35.2 40.3C35.5 41.4 35.2 42.5 34.5 43.2L32.9 44.8C32.3 45.4 31.5 45.2 31.1 44.5L23.3 30.1L17.4 36L18.2 42C18.3 42.6 18.1 43.2 17.6 43.7L16.6 44.6C16.2 45.1 15.3 45 15 44.4L10.8 37.2L3.6 33C3 32.7 2.9 31.8 3.4 31.4L4.3 30.4C4.8 29.9 5.4 29.7 6 29.8L12 30.6L17.9 24.7L3.5 16.9C2.8 16.5 2.6 15.7 3.2 15.1L4.8 13.5C5.5 12.8 6.6 12.5 7.7 12.8L25.9 16.7L31.9 10.7C34.4 8.2 37.6 7.2 39.2 8.8Z', 'M41 33.2 45.8 38 41 42.8 36.2 38 41 33.2Z'],
  'aiplans': ['M21 8.5Q22.9 25.1 39.5 27Q22.9 28.9 21 45.5Q19.1 28.9 2.5 27Q19.1 25.1 21 8.5ZM39 33.5Q39.6 38.9 45 39.5Q39.6 40.1 39 45.5Q38.4 40.1 33 39.5Q38.4 38.9 39 33.5Z', 'M38.5 5 44.5 11 38.5 17 32.5 11 38.5 5Z'],
  'countries': ['M16.8 20.7H28.2C28.4 22.2 28.5 23.8 28.5 25.5C28.5 27.2 28.4 28.8 28.2 30.3H16.8C16.6 28.8 16.5 27.2 16.5 25.5C16.5 23.8 16.6 22.2 16.8 20.7ZM4 25.5C4 23.8 4.2 22.2 4.6 20.7H14.3C14.1 22.2 14 23.8 14 25.5C14 27.2 14.1 28.8 14.3 30.3H4.6C4.2 28.8 4 27.2 4 25.5ZM30.7 30.3C30.9 28.8 31 27.2 31 25.5C31 23.8 30.9 22.2 30.7 20.7H34.7L36.5 22.5L38.3 20.7H40.4C40.8 22.2 41 23.8 41 25.5C41 27.2 40.8 28.8 40.4 30.3ZM22.5 7C25 7 27.4 7.5 29.6 8.4L27.5 10.5C26.1 8.3 24.4 7 22.5 7C19 7 16 11.7 14.7 18.3H5.5C8.3 11.7 14.8 7 22.5 7ZM14.7 32.7C16 39.3 19 44 22.5 44C14.8 44 8.3 39.3 5.5 32.7ZM22.5 44C26 44 29 39.3 30.3 32.7H39.5C36.7 39.3 30.2 44 22.5 44ZM27.9 32.7C26.9 37.9 24.8 41.4 22.5 41.4C20.2 41.4 18.1 37.9 17.1 32.7ZM22.5 9.6C24.8 9.6 26.9 13.1 27.9 18.3H17.1C18.1 13.1 20.2 9.6 22.5 9.6ZM29.7 15.7 32.3 18.3H30.3C30.2 17.4 30 16.5 29.7 15.7Z', 'M36.5 5 43.5 12 36.5 19 29.5 12 36.5 5Z'],
  'cities': ['M19.8 15.5H29.6C30.9 15.5 32 16.6 32 17.9V41.1C32 41.2 32 41.3 32 41.4H34.3C34.3 41.4 34.3 41.3 34.3 41.3V23.7C34.3 22.5 35.3 21.5 36.5 21.5H41.7C42.9 21.5 43.9 22.5 43.9 23.7V41.3C43.9 41.4 43.9 41.4 43.9 41.5C44.5 41.6 45 42.2 45 42.9C45 43.7 44.3 44.4 43.5 44.4H4.5C3.7 44.4 3 43.7 3 42.9C3 42.1 3.7 41.4 4.5 41.4H4.5C4.5 41.4 4.5 41.3 4.5 41.3V27.7C4.5 26.5 5.5 25.5 6.7 25.5H12.9C14.1 25.5 15.1 26.5 15.1 27.7V41.3C15.1 41.3 15.1 41.4 15.1 41.4H17.4C17.4 41.3 17.4 41.2 17.4 41.1V17.9C17.4 16.6 18.5 15.5 19.8 15.5ZM23.6 35C22.9 35 22.4 35.5 22.4 36.2V40.2C22.4 40.9 22.9 41.4 23.6 41.4H25.8C26.5 41.4 27 40.9 27 40.2V36.2C27 35.5 26.5 35 25.8 35ZM9.4 31C9 31 8.6 31.4 8.6 31.8V33.6C8.6 34 9 34.4 9.4 34.4H10.8C11.2 34.4 11.6 34 11.6 33.6V31.8C11.6 31.4 11.2 31 10.8 31ZM21.8 21C21.4 21 21 21.4 21 21.8V23.6C21 24 21.4 24.4 21.8 24.4H23.2C23.6 24.4 24 24 24 23.6V21.8C24 21.4 23.6 21 23.2 21ZM26.8 21C26.4 21 26 21.4 26 21.8V23.6C26 24 26.4 24.4 26.8 24.4H28.2C28.6 24.4 29 24 29 23.6V21.8C29 21.4 28.6 21 28.2 21ZM21.8 27.5C21.4 27.5 21 27.9 21 28.3V30.1C21 30.5 21.4 30.9 21.8 30.9H23.2C23.6 30.9 24 30.5 24 30.1V28.3C24 27.9 23.6 27.5 23.2 27.5ZM26.8 27.5C26.4 27.5 26 27.9 26 28.3V30.1C26 30.5 26.4 30.9 26.8 30.9H28.2C28.6 30.9 29 30.5 29 30.1V28.3C29 27.9 28.6 27.5 28.2 27.5ZM37.8 27C37.4 27 37 27.4 37 27.8V29.6C37 30 37.4 30.4 37.8 30.4H39.2C39.6 30.4 40 30 40 29.6V27.8C40 27.4 39.6 27 39.2 27ZM9.4 36.5C9 36.5 8.6 36.9 8.6 37.3V39.1C8.6 39.5 9 39.9 9.4 39.9H10.8C11.2 39.9 11.6 39.5 11.6 39.1V37.3C11.6 36.9 11.2 36.5 10.8 36.5ZM37.8 32.5C37.4 32.5 37 32.9 37 33.3V35.1C37 35.5 37.4 35.9 37.8 35.9H39.2C39.6 35.9 40 35.5 40 35.1V33.3C40 32.9 39.6 32.5 39.2 32.5Z', 'M24.7 3.2 29.9 8.4 24.7 13.6 19.5 8.4 24.7 3.2Z'],
  'events': ['M22.6 14.6C23.4 13.7 24.6 13.7 25.4 14.6C30 19.6 36 23 43 25C44.4 25.4 45 26.6 44.6 28C43.8 30.6 40.4 31.4 38.2 29.4C36 31.6 32.6 31.6 30.6 29.4C28.6 31.6 25.6 31.8 24 29.6C22.4 31.8 19.4 31.6 17.4 29.4C15.4 31.6 12 31.6 9.8 29.4C7.6 31.4 4.2 30.6 3.4 28C3 26.6 3.6 25.4 5 25C12 23 18 19.6 22.6 14.6ZM8.6 33.4C10.6 34.2 13.8 34 17.4 32.6C19.6 33.8 22 33.8 24 32.8C26 33.8 28.4 33.8 30.6 32.6C34.2 34 37.4 34.2 39.4 33.4L40.4 42C40.5 42.5 40.3 43 39.9 43.4C39.6 43.8 39.1 44 38.6 44H29.5C27.1 41.3 25.3 38.5 24 34.5C22.7 38.5 20.9 41.3 18.5 44H9.4C8.9 44 8.4 43.8 8.1 43.4C7.7 43 7.5 42.5 7.6 42Z', 'M24 2.4 29 7.4 24 12.4 19 7.4 24 2.4Z'],
  'recipes': ['M5.5 33.5C5.5 23.3 13.8 15 24 15C34.2 15 42.5 23.3 42.5 33.5ZM5.8 36.4H42.2C43.7 36.4 45 37.7 45 39.2C45 40.7 43.7 42 42.2 42H5.8C4.3 42 3 40.7 3 39.2C3 37.7 4.3 36.4 5.8 36.4ZM11.3 28.1Q11.1 28.6 11.3 29.1Q11.6 29.5 12.1 29.7Q12.6 29.9 13.1 29.7Q13.5 29.4 13.7 28.9Q15.4 24.3 20 22.4Q20.5 22.2 20.7 21.7Q20.9 21.2 20.7 20.7Q20.5 20.2 20 20Q19.5 19.8 19 20Q13.3 22.3 11.3 28.1Z', 'M24 4.6 28.8 9.4 24 14.2 19.2 9.4 24 4.6Z'],
  'settings': ['M3.6 25.8V22.2C3.6 20.8 4.8 19.6 6.2 19.6H9.4C9.7 18.6 10.1 17.7 10.6 16.8L8.3 14.5C7.3 13.5 7.3 11.9 8.3 10.8L10.8 8.3C11.9 7.3 13.5 7.3 14.5 8.3L16.8 10.6C17.7 10.1 18.6 9.7 19.6 9.4V6.2C19.6 4.8 20.8 3.6 22.2 3.6H25.8C27.2 3.6 28.4 4.8 28.4 6.2V9.4C29.4 9.7 30.3 10.1 31.2 10.6L33.5 8.3C34.5 7.3 36.1 7.3 37.2 8.3L39.7 10.8C40.7 11.9 40.7 13.5 39.7 14.5L37.4 16.8C37.9 17.7 38.3 18.6 38.6 19.6H41.8C43.2 19.6 44.4 20.8 44.4 22.2V25.8C44.4 27.2 43.2 28.4 41.8 28.4H38.6C38.3 29.4 37.9 30.3 37.4 31.2L39.7 33.5C40.7 34.5 40.7 36.1 39.7 37.2L37.2 39.7C36.1 40.7 34.5 40.7 33.5 39.7L31.2 37.4C30.3 37.9 29.4 38.3 28.4 38.6V41.8C28.4 43.2 27.2 44.4 25.8 44.4H22.2C20.8 44.4 19.6 43.2 19.6 41.8V38.6C18.6 38.3 17.7 37.9 16.8 37.4L14.5 39.7C13.5 40.7 11.9 40.7 10.8 39.7L8.3 37.2C7.3 36.1 7.3 34.5 8.3 33.5L10.6 31.2C10.1 30.3 9.7 29.4 9.4 28.4H6.2C4.8 28.4 3.6 27.2 3.6 25.8ZM24 13.6 13.6 24 24 34.4 34.4 24Z', 'M24 17.2 30.8 24 24 30.8 17.2 24 24 17.2Z'],
  'edit': ['M28.2 12 36 19.8 19.4 36.4 9.6 39.6C8.8 39.9 8.1 39.2 8.4 38.4L11.6 28.6ZM30.4 9.9 32.8 7.4C34.2 6.1 36.3 6.1 37.6 7.4L40.6 10.4C41.9 11.7 41.9 13.8 40.6 15.2L38.1 17.6Z', ''],
  'save': ['M12 9C12 6.2 14.2 4 17 4H31C33.8 4 36 6.2 36 9V42.4C36 44 34.2 44.9 32.9 43.9L24 37L15.1 43.9C13.8 44.9 12 44 12 42.4ZM24 10.9 15.4 19.5 24 28.1 32.6 19.5Z', 'M24 14.1 29.4 19.5 24 24.9 18.6 19.5 24 14.1Z'],
  'lock': ['M34.8 20.1C37.5 20.4 39.5 22.7 39.5 25.5V38.5C39.5 41.5 37 44 34 44H14C11 44 8.5 41.5 8.5 38.5V25.5C8.5 22.7 10.5 20.4 13.2 20.1V14.4Q13.2 9.9 16.4 6.8Q19.5 3.6 24 3.6Q28.5 3.6 31.6 6.8Q34.8 9.9 34.8 14.4ZM17.6 20H30.4V14.4Q30.4 11.7 28.5 9.9Q26.7 8 24 8Q21.3 8 19.5 9.9Q17.6 11.7 17.6 14.4ZM24 24 16 32 24 40 32 32Z', 'M24 27 29 32 24 37 19 32 24 27Z'],
  'trash': ['M10 17.5H38L36 40C35.8 42.3 33.9 44 31.6 44H16.4C14.1 44 12.2 42.3 12 40ZM8.8 10.4H39.2C40.5 10.4 41.5 11.4 41.5 12.7C41.5 14 40.5 15 39.2 15H8.8C7.5 15 6.5 14 6.5 12.7C6.5 11.4 7.5 10.4 8.8 10.4ZM21 24Q21 23.7 20.9 23.5Q20.8 23.2 20.6 23Q20.4 22.8 20.1 22.7Q19.9 22.6 19.6 22.6Q19.3 22.6 19.1 22.7Q18.8 22.8 18.6 23Q18.4 23.2 18.3 23.5Q18.2 23.7 18.2 24V37Q18.2 37.3 18.3 37.5Q18.4 37.8 18.6 38Q18.8 38.2 19.1 38.3Q19.3 38.4 19.6 38.4Q19.9 38.4 20.1 38.3Q20.4 38.2 20.6 38Q20.8 37.8 20.9 37.5Q21 37.3 21 37ZM29.8 24Q29.8 23.7 29.7 23.5Q29.6 23.2 29.4 23Q29.2 22.8 28.9 22.7Q28.7 22.6 28.4 22.6Q28.1 22.6 27.9 22.7Q27.6 22.8 27.4 23Q27.2 23.2 27.1 23.5Q27 23.7 27 24V37Q27 37.3 27.1 37.5Q27.2 37.8 27.4 38Q27.6 38.2 27.9 38.3Q28.1 38.4 28.4 38.4Q28.7 38.4 28.9 38.3Q29.2 38.2 29.4 38Q29.6 37.8 29.7 37.5Q29.8 37.3 29.8 37Z', 'M24 2.4 27.6 6 24 9.6 20.4 6 24 2.4Z'],
  'money': ['M8.5 10.5H39.5C42.5 10.5 45 13 45 16V32C45 35 42.5 37.5 39.5 37.5H8.5C5.5 37.5 3 35 3 32V16C3 13 5.5 10.5 8.5 10.5ZM24 14.6 14.6 24 24 33.4 33.4 24ZM8.4 24C8.4 25.2 9.4 26.2 10.6 26.2C11.8 26.2 12.8 25.2 12.8 24C12.8 22.8 11.8 21.8 10.6 21.8C9.4 21.8 8.4 22.8 8.4 24ZM35.2 24C35.2 25.2 36.2 26.2 37.4 26.2C38.6 26.2 39.6 25.2 39.6 24C39.6 22.8 38.6 21.8 37.4 21.8C36.2 21.8 35.2 22.8 35.2 24Z', 'M24 18 30 24 24 30 18 24 24 18Z'],
  'days': ['M42 20.7V38C42 41.3 39.3 44 36 44H12C8.7 44 6 41.3 6 38V20.7ZM12 9H13.5V5.5Q13.5 5.1 13.7 4.7Q13.8 4.4 14.1 4.1Q14.4 3.8 14.7 3.7Q15.1 3.5 15.5 3.5Q15.9 3.5 16.3 3.7Q16.6 3.8 16.9 4.1Q17.2 4.4 17.3 4.7Q17.5 5.1 17.5 5.5V9H30.5V5.5Q30.5 5.1 30.7 4.7Q30.8 4.4 31.1 4.1Q31.4 3.8 31.7 3.7Q32.1 3.5 32.5 3.5Q32.9 3.5 33.3 3.7Q33.6 3.8 33.9 4.1Q34.2 4.4 34.3 4.7Q34.5 5.1 34.5 5.5V9H36C39.3 9 42 11.7 42 15V18.1H6V15C6 11.7 8.7 9 12 9ZM24 23.2 15.6 31.6 24 40 32.4 31.6Z', 'M24 26.2 29.4 31.6 24 37 18.6 31.6 24 26.2Z'],
};

final Map<String, List<Path>> _sfIconCache = {};

/// يحوّل مسار SVG إلى Path — أوامر M L H V Q C Z المطلقة بس، وهي اللي تستخدمها أيقوناتنا
Path _sfParsePath(String d) {
  final path = Path();
  final tokens = RegExp(r'[A-Z]|-?[0-9]*[.]?[0-9]+').allMatches(d).map((m) => m[0]!).toList();
  var i = 0, x = 0.0, y = 0.0, cmd = '';
  double n() => double.parse(tokens[i++]);
  while (i < tokens.length) {
    if (RegExp('[A-Z]').hasMatch(tokens[i])) cmd = tokens[i++];
    switch (cmd) {
      case 'M':
        path.moveTo(x = n(), y = n());
        cmd = 'L';
      case 'L':
        path.lineTo(x = n(), y = n());
      case 'H':
        path.lineTo(x = n(), y);
      case 'V':
        path.lineTo(x, y = n());
      case 'Q':
        path.quadraticBezierTo(n(), n(), x = n(), y = n());
      case 'C':
        path.cubicTo(n(), n(), n(), n(), x = n(), y = n());
      case 'Z':
        path.close();
      default:
        throw FormatException('SfIcon: $cmd');
    }
  }
  return path;
}

class SfIcon extends StatelessWidget {
  final String name;
  final double size;
  final Color? color;
  final Color dot; // لون النقطة، نغيره لو الأيقونة على زر برتقالي

  const SfIcon(this.name, {super.key, this.size = 30, this.color, this.dot = AppColors.accent});

  @override
  Widget build(BuildContext context) {
    final paths = _sfIconCache[name] ??= [for (final d in _sfIconPaths[name]!) _sfParsePath(d)];
    return CustomPaint(
      size: Size.square(size),
      painter: _SfIconPainter(paths, color ?? AppPalette.of(context).brand, dot),
    );
  }
}

class _SfIconPainter extends CustomPainter {
  final List<Path> paths;
  final Color color;
  final Color dot;

  const _SfIconPainter(this.paths, this.color, this.dot);

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 48);
    canvas.drawPath(paths[0], Paint()..color = color);
    canvas.drawPath(paths[1], Paint()..color = dot);
  }

  @override
  bool shouldRepaint(_SfIconPainter old) => old.color != color || old.dot != dot || old.paths != paths;
}
