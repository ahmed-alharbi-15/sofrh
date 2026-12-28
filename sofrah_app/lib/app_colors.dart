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
