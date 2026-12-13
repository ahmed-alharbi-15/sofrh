import 'package:cached_network_image/cached_network_image.dart';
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

  const SfPhoto({super.key, required this.url, this.alignment = Alignment.center});

  @override
  Widget build(BuildContext context) {
    final fallback = Container(color: AppColors.imagePlaceholder);
    if (url.isEmpty) return fallback;
    return CachedNetworkImage(
      imageUrl: url,
      fit: BoxFit.cover,
      alignment: alignment,
      width: double.infinity,
      height: double.infinity,
      placeholder: (_, _) => fallback,
      errorWidget: (_, _, _) => fallback,
    );
  }
}

class SfPageHero extends StatelessWidget {
  final String image;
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
        Positioned.fill(child: SfPhoto(url: image)),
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
              Image.network(kLogoUrl, height: 40),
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
