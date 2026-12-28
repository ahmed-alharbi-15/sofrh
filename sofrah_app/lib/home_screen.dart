import 'dart:async';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'app_colors.dart';
import 'countries_screen.dart' show Country, cachedCountries, loadSiteCities;
import 'country_details_screen.dart';
import 'favorites_service.dart' show SiteCities, SiteContent, searchWords;
import 'image_url.dart';
import 'main_navigation.dart' show AppConfig;
import 'trip_planner_screen.dart' show openSiteCard;

const String _heroImage =
    'https://sofrh.vercel.app/img/Anse%20Royale%20Seychelles.jpg';
const String _cdn =
    'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_900,c_limit';

class HomeScreen extends StatefulWidget {
  final ValueChanged<int>? onNavigate;
  final AppConfig config;

  const HomeScreen({super.key, this.onNavigate, this.config = const AppConfig()});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  void _go(int index) => widget.onNavigate?.call(index);

  static String _key(String slug) =>
      slug.toLowerCase().replaceAll('-', '').replaceAll('morocco', 'moroco');

  Future<List<Country>> _featured() async {
    final ids = widget.config.featured.map(_key).toList();
    if (ids.isEmpty) return [];
    try {
      final all = await cachedCountries();
      final picked = <Country>[];
      for (final id in ids) {
        for (final c in all) {
          if (c.isActive && _key(c.slug) == id) {
            picked.add(c);
            break;
          }
        }
      }
      return picked;
    } catch (_) {
      return [];
    }
  }

  Future<List<Country>>? _featuredFuture;
  String _featuredKey = '';

  Future<List<Country>> _featuredCached() {
    final key = widget.config.featured.join(',');
    if (_featuredFuture == null || key != _featuredKey) {
      _featuredKey = key;
      _featuredFuture = _featured();
    }
    return _featuredFuture!;
  }

  void _openCountry(Country country) {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => CountryDetailsScreen(country: country)),
    );
  }

  Future<void> _openSearch() => Navigator.of(context, rootNavigator: true).push(
        MaterialPageRoute(builder: (_) => const SiteSearchScreen()),
      );

  Future<void> _openSlug(String slug) async {
    try {
      final c = (await cachedCountries()).where((c) => c.isActive && _key(c.slug) == _key(slug)).firstOrNull;
      if (!mounted) return;
      c == null ? _go(1) : _openCountry(c);
    } catch (_) {
      if (mounted) _go(1);
    }
  }

  Widget _destGrid(List<Widget> cards) {
    return GridView(
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        mainAxisExtent: 240,
      ),
      shrinkWrap: true,
      padding: EdgeInsets.zero,
      physics: const NeverScrollableScrollPhysics(),
      children: cards,
    );
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);

    return Scaffold(
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          _Hero(onSearch: _openSearch, onPlan: () => _go(4), onCountries: () => _go(1)),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (widget.config.bannerEnabled &&
                    (widget.config.bannerTitle.isNotEmpty || widget.config.bannerText.isNotEmpty)) ...[
                  _Banner(
                    config: widget.config,
                    onTap: widget.config.bannerTab >= 0 ? () => _go(widget.config.bannerTab) : null,
                  ),
                  const SizedBox(height: 24),
                ],
                const SizedBox(height: 20),
                _Stats(pal: pal),
                const SizedBox(height: 14),
                Text(
                  'كل المحتوى حلال، وكل الأسعار بالريال السعودي.',
                  textAlign: TextAlign.center,
                  style: AppText.small(pal.ink2),
                ),
                const SizedBox(height: 36),
                _SectionHead(
                  eyebrow: 'وجهات مختارة',
                  title: 'وين السفرة الجاية؟',
                  link: 'كل الدول',
                  onLink: () => _go(1),
                ),
                const SizedBox(height: 20),
                FutureBuilder<List<Country>>(
                  future: _featuredCached(),
                  builder: (context, snapshot) {
                    final picked = snapshot.data ?? const <Country>[];
                    if (picked.isNotEmpty) {
                      return _destGrid([
                        for (final c in picked)
                          _DestCard(name: c.name, image: sfThumb(c.imageUrl, 600), onTap: () => _openCountry(c)),
                      ]);
                    }
                    return _destGrid([
                      _DestCard(name: 'تركيا', image: '$_cdn/Istanbul.jpg', onTap: () => _go(1)),
                      _DestCard(name: 'اليابان', image: '$_cdn/japan-logo.jpg', onTap: () => _go(1)),
                      _DestCard(name: 'المالديف', image: '$_cdn/Maldives.jpg', onTap: () => _go(1)),
                      _DestCard(name: 'فرنسا', image: '$_cdn/v1794778648/france.jpg', onTap: () => _go(1)),
                    ]);
                  },
                ),
                const SizedBox(height: 36),
                _Feature(
                  eyebrow: '01 — الدول',
                  title: 'اكتشف العالم',
                  subtitle: 'دولة دولة، ومدينة مدينة',
                  body: 'لكل دولة مدنها، ولكل مدينة معالمها ومطاعمها ومقاهيها وفعالياتها، مع صور ووصف مختصر.',
                  media: _Rotator(items: _kPlaceShow, onOpen: (s) => _openSlug(s.slug)),
                  link: 'تصفح الدول',
                  onTap: () => _go(1),
                ),
                const SizedBox(height: 36),
                _Feature(
                  eyebrow: '02 — الوصفات',
                  title: 'اطبخ أكل البلد',
                  subtitle: 'قبل لا تسافر له',
                  body: 'أكثر من 1,150 وصفة بمقادير شخص واحد: مكونات، بهارات، صوصات، وخطوات واضحة.',
                  media: _Rotator(items: _kRecipeShow, unit: 'لشخص واحد', onOpen: (s) => openSiteCard(context, 'recipe', s.ref)),
                  link: 'كل الوصفات',
                  onTap: () => _go(3),
                ),
                const SizedBox(height: 36),
                _Feature(
                  eyebrow: '03 — الفعاليات',
                  title: 'اعرف وش يصير',
                  subtitle: 'ومتى، وكم يكلّف',
                  body: 'مواسم ومهرجانات وسفاري وشواطئ. لكل فعالية موقعها ومدتها وطقسها وأقرب مطار، وتكلفة تقديرية بالريال.',
                  media: _Rotator(items: _kEventShow, onOpen: (s) => openSiteCard(context, 'event', s.ref)),
                  link: 'كل الفعاليات',
                  onTap: () => _go(2),
                ),
                const SizedBox(height: 36),
                _AiShowcase(onPlan: () => _go(4)),
                const SizedBox(height: 36),
                _PlanTeaser(onTap: () => _go(4)),
                const SizedBox(height: 36),
                _CtaBand(onPlan: () => _go(4)),
                const SizedBox(height: 28),
                const _Partners(),
                const SizedBox(height: 36),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Hero extends StatelessWidget {
  final VoidCallback onSearch;
  final VoidCallback onPlan;
  final VoidCallback onCountries;

  const _Hero({
    required this.onSearch,
    required this.onPlan,
    required this.onCountries,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final top = MediaQuery.of(context).padding.top + 64;

    return Stack(
      children: [
        Positioned.fill(
          child: CachedNetworkImage(
            imageUrl: _heroImage,
            fit: BoxFit.cover,
            alignment: const Alignment(0, -0.3),
            placeholder: (_, _) => Container(color: AppColors.imagePlaceholder),
            errorWidget: (_, _, _) => Container(color: AppColors.imagePlaceholder),
          ),
        ),
        Positioned.fill(
          child: Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.bottomCenter,
                end: Alignment.topCenter,
                colors: [Color(0x99280C64), Color(0x26280C64)],
              ),
            ),
          ),
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 80,
          child: Container(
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
          padding: EdgeInsets.fromLTRB(18, top + 56, 18, 72),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('سفرة', style: AppText.eyebrow(AppColors.eyebrowOnPhoto)),
              const SizedBox(height: 10),
              Text.rich(
                TextSpan(
                  children: [
                    const TextSpan(text: 'سفرة تخطط لك رحلتك\n'),
                    TextSpan(
                      text: 'من أول وجهة لآخر لقمة',
                      style: AppText.h1(color: AppColors.accent),
                    ),
                  ],
                ),
                style: AppText.h1().copyWith(
                  shadows: const [
                    Shadow(color: Color(0x731E0850), blurRadius: 22, offset: Offset(0, 2)),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Text(
                'اختر وجهتك من 194 دولة، خذ وصفات من مطبخها، شوف فعالياتها، وخل «خطتي» تطلع لك بطاقة صعود تناسب ميزانيتك.',
                style: AppText.body(Colors.white),
              ),
              const SizedBox(height: 14),
              _GlassSearch(onSubmit: onSearch),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  _PillButton(label: 'خطط رحلتك', filled: true, onTap: onPlan),
                  _PillButton(label: 'تصفح الدول', filled: false, onTap: onCountries),
                  _PillButton(
                    label: 'برج',
                    filled: false,
                    icon: 'assets/partners/burj.png',
                    onTap: () => launchUrl(Uri.parse('https://useburj.com/get'), mode: LaunchMode.externalApplication),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// شكلها خانة بحث، والضغط يفتح صفحة البحث (دول ومدن ووصفات وفعاليات)
class _GlassSearch extends StatelessWidget {
  final VoidCallback onSubmit;

  const _GlassSearch({required this.onSubmit});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: 'ابحث عن دولة أو مدينة أو وصفة أو فعالية',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onSubmit,
        child: Container(
          padding: const EdgeInsets.all(6),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.18),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Colors.white.withValues(alpha: 0.38)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Container(
                  height: 44,
                  alignment: AlignmentDirectional.centerStart,
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.94),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    'دولة، مدينة، أكلة أو فعالية',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppText.sans(size: 14, color: const Color(0xFF6B5F86)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                width: 46,
                height: 44,
                decoration: BoxDecoration(color: AppColors.accent, borderRadius: BorderRadius.circular(10)),
                child: const Icon(Icons.search, color: AppColors.ink, size: 20),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PillButton extends StatelessWidget {
  final String label;
  final bool filled;
  final String? icon;
  final VoidCallback onTap;

  const _PillButton({
    required this.label,
    required this.filled,
    this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: filled ? AppColors.accent : Colors.white.withValues(alpha: 0.18),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: filled
            ? BorderSide.none
            : BorderSide(color: Colors.white.withValues(alpha: 0.38)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[Image.asset(icon!, width: 24, height: 22), const SizedBox(width: 6)],
              Text(
                label,
                style: AppText.button(filled ? AppColors.ink : Colors.white),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Stats extends StatelessWidget {
  final AppPalette pal;

  const _Stats({required this.pal});

  @override
  Widget build(BuildContext context) {
    const items = [
      ['194', 'دولة'],
      ['1,150+', 'وصفة'],
      ['1,160+', 'فعالية'],
      ['6', 'قارات'],
    ];

    Widget cell(List<String> item) => Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 8),
            child: Column(
              children: [
                Text(item[0], style: AppText.mono(size: 24, color: pal.ink, height: 1.2)),
                const SizedBox(height: 4),
                Text(item[1], style: AppText.small(pal.ink2)),
              ],
            ),
          ),
        );

    return Container(
      decoration: BoxDecoration(
        border: Border.symmetric(horizontal: BorderSide(color: pal.line)),
      ),
      child: Column(
        children: [
          Row(children: [cell(items[0]), cell(items[1])]),
          Divider(height: 1, color: pal.line),
          Row(children: [cell(items[2]), cell(items[3])]),
        ],
      ),
    );
  }
}

class _SectionHead extends StatelessWidget {
  final String eyebrow;
  final String title;
  final String link;
  final VoidCallback onLink;

  const _SectionHead({
    required this.eyebrow,
    required this.title,
    required this.link,
    required this.onLink,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(eyebrow, style: AppText.eyebrow(pal.accentInk)),
              const SizedBox(height: 6),
              Text(title, style: AppText.h2(pal.brand)),
            ],
          ),
        ),
        _TextLink(label: link, onTap: onLink),
      ],
    );
  }
}

class _TextLink extends StatelessWidget {
  final String label;
  final VoidCallback onTap;

  const _TextLink({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return InkWell(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 44),
        alignment: Alignment.center,
        child: Container(
          padding: const EdgeInsets.only(bottom: 4),
          decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: AppColors.accent)),
          ),
          child: Text.rich(
            TextSpan(
              children: [
                TextSpan(text: '$label '),
                const TextSpan(text: '←', style: TextStyle(color: AppColors.accent)),
              ],
            ),
            style: AppText.sans(size: 14, weight: FontWeight.w600, color: pal.ink),
          ),
        ),
      ),
    );
  }
}

class _Photo extends StatelessWidget {
  final String url;

  const _Photo({required this.url});

  @override
  Widget build(BuildContext context) {
    return SfPhoto(url: url);
  }
}

class _DestCard extends StatelessWidget {
  final String name;
  final String image;
  final VoidCallback onTap;

  const _DestCard({required this.name, required this.image, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: Stack(
          fit: StackFit.expand,
          children: [
            _Photo(url: image),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  stops: [0, 0.62],
                  colors: [Color(0xE6100628), Color(0x00100628)],
                ),
              ),
            ),
            Positioned(
              right: 14,
              left: 14,
              bottom: 14,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, style: AppText.h3(Colors.white)),
                  Text(
                    'استكشف ←',
                    style: AppText.sans(
                      size: 12,
                      weight: FontWeight.w700,
                      color: AppColors.accentOnPurple,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Feature extends StatelessWidget {
  final String eyebrow;
  final String title;
  final String subtitle;
  final String body;
  final Widget media;
  final String link;
  final VoidCallback onTap;

  const _Feature({
    required this.eyebrow,
    required this.title,
    required this.subtitle,
    required this.body,
    required this.media,
    required this.link,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(eyebrow, style: AppText.eyebrow(pal.accentInk)),
        const SizedBox(height: 10),
        Text.rich(
          TextSpan(
            children: [
              TextSpan(text: '$title\n'),
              TextSpan(text: subtitle, style: TextStyle(color: pal.ink3)),
            ],
          ),
          style: AppText.h2(pal.brand),
        ),
        const SizedBox(height: 10),
        Text(body, style: AppText.body(pal.ink3)),
        const SizedBox(height: 16),
        media,
        const SizedBox(height: 8),
        _TextLink(label: link, onTap: onTap),
      ],
    );
  }
}

class _PlanTeaser extends StatelessWidget {
  final VoidCallback onTap;

  const _PlanTeaser({required this.onTap});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('04 — خطتي', style: AppText.eyebrow(pal.accentInk)),
        const SizedBox(height: 10),
        Text.rich(
          TextSpan(
            children: [
              const TextSpan(text: '5 أسئلة،\n'),
              TextSpan(text: 'وتطلع لك بطاقة صعود', style: TextStyle(color: pal.ink3)),
            ],
          ),
          style: AppText.h2(pal.brand),
        ),
        const SizedBox(height: 10),
        Text(
          'حدد ميزانيتك ونوع رحلتك وعدد المسافرين والمدة، وخطتي تقترح لك أفضل الوجهات اللي تناسبك.',
          style: AppText.body(pal.ink3),
        ),
        const SizedBox(height: 16),
        GestureDetector(
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: const RadialGradient(
                center: Alignment(-0.6, -0.8),
                radius: 1.3,
                colors: [Color(0xFF5A2BC4), Color(0xFF32127A), Color(0xFF1A0846)],
                stops: [0, 0.45, 1],
              ),
            ),
            child: const _BoardingPass(),
          ),
        ),
        const SizedBox(height: 16),
        SfTakeoffButton(label: 'ابدأ خطتك', onTap: onTap),
      ],
    );
  }
}

class _BoardingPass extends StatefulWidget {
  const _BoardingPass();

  @override
  State<_BoardingPass> createState() => _BoardingPassState();
}

class _BoardingPassState extends State<_BoardingPass> with _AutoTurn {
  int _at = 0;

  @override
  Duration get every => const Duration(milliseconds: 4800);

  @override
  void turn() => setState(() => _at = (_at + 1) % _kTrips.length);

  @override
  Widget build(BuildContext context) {
    final trip = _kTrips[_at];
    const purple = AppColors.brand;
    const muted = Color(0xFF6B5F86);

    Widget swap(String key, Widget w) => AnimatedSwitcher(
          duration: const Duration(milliseconds: 380),
          child: KeyedSubtree(key: ValueKey(key), child: w),
        );

    Widget code(String c, String city, CrossAxisAlignment align) => Column(
          crossAxisAlignment: align,
          children: [
            Text(c, style: AppText.mono(size: 28, weight: FontWeight.w400, color: purple, height: 1)),
            const SizedBox(height: 4),
            Text(city, style: AppText.sans(size: 12, color: muted)),
          ],
        );

    Widget info(String k, String v) => Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(k, style: AppText.mono(size: 10, color: muted, letterSpacing: 1)),
              swap(v, Text(v, style: AppText.sans(size: 13, weight: FontWeight.w600, color: AppColors.ink))),
            ],
          ),
        );

    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: Container(
        color: AppColors.bg,
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(3),
                            decoration: BoxDecoration(
                              color: purple,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Image(image: CachedNetworkImageProvider(kLogoUrl), height: 26),
                          ),
                          const Spacer(),
                          Text('TRAVEL PASS', style: AppText.mono(size: 11, color: purple, letterSpacing: 1.3)),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          code('RUH', 'الرياض', CrossAxisAlignment.start),
                          const Expanded(
                            child: Padding(
                              padding: EdgeInsets.symmetric(horizontal: 8),
                              child: Icon(Icons.flight, color: AppColors.accent, size: 20, textDirection: TextDirection.ltr),
                            ),
                          ),
                          swap('to$_at', code(trip.code, trip.city, CrossAxisAlignment.end)),
                        ],
                      ),
                      const SizedBox(height: 14),
                      const Divider(height: 1, color: AppColors.line),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          info('BUDGET', sfMoney(context, trip.budget)),
                          info('TYPE', trip.type),
                          info('NIGHTS', trip.nights),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              Container(
                width: 48,
                decoration: const BoxDecoration(
                  color: AppColors.accent,
                  border: Border(
                    right: BorderSide(color: Color(0x40000000), width: 2),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CtaBand extends StatelessWidget {
  final VoidCallback onPlan;

  const _CtaBand({required this.onPlan});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 48, 18, 18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(32),
        // بنفسجي سفرة من فوق يندمج مع أسود Burj تحت
        gradient: const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF5A2BC4), Color(0xFF32127A), Color(0xFF1A0846), Color(0xFF060606)],
          stops: [0, 0.3, 0.55, 1],
        ),
      ),
      child: Column(
        children: [
          Image(image: CachedNetworkImageProvider(kLogoUrl), height: 64),
          const SizedBox(height: 18),
          Text(
            'رحلتك الجاية تبدأ من سفرة',
            textAlign: TextAlign.center,
            style: AppText.h2(const Color(0xFFFAF5EB)),
          ),
          const SizedBox(height: 10),
          Text(
            'سجّل واحفظ دولك ووصفاتك وفعالياتك، وخل خطتك جاهزة قبل التذكرة.',
            textAlign: TextAlign.center,
            style: AppText.body(const Color(0xCCFAF5EB)),
          ),
          const SizedBox(height: 18),
          _PillButton(label: 'خطط رحلتك', filled: true, onTap: onPlan),
          const SizedBox(height: 32),
          const _BurjCard(),
        ],
      ),
    );
  }
}

// ===== شركاء النجاح (آخر الرئيسية) =====
// لإضافة شريك جديد: زِد سطر في القائمة (الاسم، الشعار، الرابط)
const _kPartners = [
  ['Burj', 'assets/partners/burj.png', 'https://useburj.com/get'],
];

class _Partners extends StatelessWidget {
  const _Partners();

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('شركاء النجاح', textAlign: TextAlign.center, style: AppText.eyebrow(pal.accentInk)),
        const SizedBox(height: 12),
        Wrap(
          alignment: WrapAlignment.center,
          spacing: 12,
          runSpacing: 12,
          children: [
            for (final p in _kPartners)
              Material(
                color: pal.surface,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: BorderSide(color: pal.line),
                ),
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () => launchUrl(Uri.parse(p[2]), mode: LaunchMode.externalApplication),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Image.asset(p[1], width: 32, height: 30),
                      const SizedBox(width: 10),
                      Text(p[0], style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.ink)),
                    ]),
                  ),
                ),
              ),
          ],
        ),
      ],
    );
  }
}

// ===== كرت Burj داخل الخاتمة =====
class _BurjCard extends StatefulWidget {
  const _BurjCard();

  @override
  State<_BurjCard> createState() => _BurjCardState();
}

class _BurjCardState extends State<_BurjCard> {
  static const _code = 'SOFRAH10';
  static const _lime = Color(0xFFA9FF02);
  bool _copied = false;

  Future<void> _copy() async {
    await Clipboard.setData(const ClipboardData(text: _code));
    if (!mounted) return;
    setState(() => _copied = true);
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _copied = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: const Color(0xC7060606),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0x47A9FF02)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text('رحلتك تحتاج برج',
                    style: AppText.sans(size: 13, weight: FontWeight.w600, color: _lime)),
              ),
              Image.asset('assets/partners/burj.png', width: 48, height: 45),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            'إنترنت بدون حد في أكثر من ١٩٠ دولة، جهّز شريحتك قبل لا تسافر',
            style: AppText.sans(size: 16, weight: FontWeight.w600, color: Colors.white, height: 1.6),
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsetsDirectional.fromSTEB(14, 8, 8, 8),
            decoration: BoxDecoration(
              color: const Color(0xFF141414),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFF6A6A6A), width: 1.5),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('كود الخصم', style: AppText.sans(size: 11, color: const Color(0xFFC9C9C9))),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(_code,
                            textDirection: TextDirection.ltr,
                            style: AppText.mono(size: 17, weight: FontWeight.w700, color: Colors.white, letterSpacing: 1.6)),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: _lime, borderRadius: BorderRadius.circular(8)),
                  child: Text('خصم ١٠٪', style: AppText.sans(size: 12, weight: FontWeight.w700, color: const Color(0xFF060606))),
                ),
                const SizedBox(width: 8),
                SizedBox(
                  height: 44,
                  child: OutlinedButton(
                    onPressed: _copy,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _copied ? _lime : Colors.white,
                      side: BorderSide(color: _copied ? _lime : const Color(0xFF6A6A6A), width: 1.5),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                    ),
                    child: Text(_copied ? 'تم النسخ ✓' : 'نسخ',
                        style: AppText.sans(size: 13, weight: FontWeight.w700, color: _copied ? _lime : Colors.white)),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 50,
            child: ElevatedButton(
              onPressed: () => launchUrl(Uri.parse('https://useburj.com/get'), mode: LaunchMode.externalApplication),
              style: ElevatedButton.styleFrom(
                backgroundColor: _lime,
                foregroundColor: const Color(0xFF060606),
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              child: Text('افتح Burj ←', style: AppText.sans(size: 15, weight: FontWeight.w700, color: const Color(0xFF060606))),
            ),
          ),
        ],
      ),
    );
  }
}

class _Banner extends StatelessWidget {
  final AppConfig config;
  final VoidCallback? onTap;

  const _Banner({required this.config, this.onTap});

  @override
  Widget build(BuildContext context) {
    final hasImage = config.bannerImage.startsWith('http');
    return Semantics(
      button: onTap != null,
      label: config.bannerTitle,
      child: GestureDetector(
        onTap: onTap,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(22),
          child: Container(
            constraints: const BoxConstraints(minHeight: 120),
            decoration: const BoxDecoration(
              gradient: RadialGradient(
                center: Alignment(-0.7, -1),
                radius: 1.6,
                colors: [Color(0xFF5A2BC4), Color(0xFF32127A), Color(0xFF1A0846)],
                stops: [0, 0.45, 1],
              ),
            ),
            child: Stack(
              children: [
                if (hasImage) ...[
                  Positioned.fill(child: SfPhoto(url: config.bannerImage)),
                  const Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: AlignmentDirectional.centerStart,
                          end: AlignmentDirectional.centerEnd,
                          colors: [Color(0xE61A0846), Color(0x331A0846)],
                        ),
                      ),
                    ),
                  ),
                ],
                Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('إعلان', style: AppText.eyebrow(AppColors.eyebrowOnPhoto)),
                      const SizedBox(height: 6),
                      if (config.bannerTitle.isNotEmpty)
                        Text(config.bannerTitle, style: AppText.h3(Colors.white)),
                      if (config.bannerText.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(config.bannerText, style: AppText.small(Colors.white.withValues(alpha: 0.85))),
                      ],
                      if (onTap != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          'شوف ←',
                          style: AppText.sans(size: 13, weight: FontWeight.w700, color: AppColors.accentOnPurple),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// ===== الكروت المتغيرة بالرئيسية (نفس قوائم الموقع) =====

class _Show {
  final String ref, name, slug, img, note, total;
  final List<(String, String)> rows;

  const _Show(this.ref, this.name, this.slug, this.img, {this.note = '', this.total = '', this.rows = const []});

  String get photo => resolveImageUrl('$_cdn/$img');
}

const _kRecipeShow = [
  _Show('kabsa', 'الكبسة', 'saudi', 'كبسة.jpg', rows: [('أرز', '100 غ'), ('دجاج', '125 غ'), ('بصل', '1 حبة صغيرة'), ('طماطم', '1 حبة صغيرة')]),
  _Show('iskender-kebab', 'إسكندر كباب', 'turkey', 'اسكندر-كباب.jpg', rows: [('لحم مفروم أو شرائح', '300 غ'), ('خبز بيتا أو خبز رقيق', '3 أرغفة'), ('زبدة', '50 غ'), ('زبادي', '200 غ')]),
  _Show('ramen', 'رامن', 'japan', 'رامن.jpg', rows: [('نودلز رامن', '100 غ'), ('مرق دجاج', '300 مل'), ('دجاج', '100 غ'), ('بيض', '1 حبة')]),
  _Show('tajine', 'الطاجين', 'moroco', 'الطاجين.jpg', rows: [('دجاج', '125 غ'), ('بصل', '1 حبة صغيرة'), ('طماطم', '1 حبة صغيرة'), ('جزر', '50 غ')]),
  _Show('nasi-goreng', 'ناسي جورينج', 'indonesia', 'Nasi_Goreng.jpg', rows: [('أرز مطبوخ بارد', '200 غ'), ('دجاج', '100 غ'), ('بيض', '2 حبة'), ('بصل', '1 حبة')]),
  _Show('butter-chicken', 'زبدة الدجاج', 'india', 'Butter_Chicken.jpg', rows: [('دجاج', '150 غ'), ('طماطم', '3 حبة'), ('بصل', '1 حبة'), ('زبدة', '40 غ')]),
  _Show('kushari', 'الكشري', 'egypt', 'الكشري.jpg', rows: [('أرز', '100 غ'), ('عدس', '50 غ'), ('مكرونة صغيرة', '50 غ'), ('حمص مسلوق', '30 غ')]),
  _Show('tacos', 'تاكو', 'mexico', 'Tacos.jpg', rows: [('تورتيلا ذرة', '2 قطعة'), ('دجاج', '125 غ'), ('بصل', '1 حبة صغيرة'), ('كزبرة خضراء', '10 غ')]),
];

const _kEventShow = [
  _Show('sodh', 'موسم السودة', 'saudi', 'v1795266992/Al-Soudah_Season.jpg', note: 'يونيو – سبتمبر', total: '2000 – 5500 ريال', rows: [('التلفريك', '65 ريال'), ('جبل السودة', 'مجاني'), ('سوق عسير الشعبي', 'مجاني')]),
  _Show('CappadociaBalloons', 'مناطيد كابادوكيا', 'turkey', 'Cappadocia.jpg', note: 'أبريل – نوفمبر', total: '1000 – 5000 ريال', rows: [('رحلة منطاد عند الفجر', '600 – 1000 ريال'), ('جولة الأودية الصخرية', '80 – 160 ريال'), ('المدن الجوفية الأثرية', '40 – 80 ريال')]),
  _Show('GizaPyramids', 'زيارة الأهرامات', 'egypt', 'زيارة_الأهرامات.jpg', note: 'طوال العام', total: '350 – 2000 ريال', rows: [('دخول منطقة الأهرامات', '40 ريال'), ('أبو الهول', 'ضمن التذكرة'), ('ركوب الجمال', '40 – 80 ريال')]),
  _Show('HaLongBay', 'خليج هالونغ', 'vietnam', 'v1788074094/Ha_Long_Bay.jpg', note: 'أكتوبر – أبريل', total: '700 – 4000 ريال', rows: [('رحلة قارب بين الجزر', '300 – 800 ريال'), ('كاياك في الكهوف', '40 – 80 ريال'), ('السباحة في الخليج', 'مجاني')]),
  _Show('NorthernLights', 'الشفق القطبي', 'iceland', 'v1788074284/Northern_Lights_Aurora_Borealis.webp', note: 'سبتمبر – مارس', total: '3000 – 18000 ريال', rows: [('جولة مشاهدة الشفق القطبي', '200 – 400 ريال'), ('المشي على الحمم البركانية', '120 – 240 ريال'), ('ينابيع البلو لاغون الحارة', '200 – 400 ريال')]),
  _Show('VeniceGondola', 'جندول فينيسيا', 'italy', 'gandola.jpg', note: 'طوال العام', total: '1500 – 10000 ريال', rows: [('ركوب الجندول في القنوات', '320 – 480 ريال'), ('ساحة سان ماركو', 'مجاني'), ('جسر ريالتو التاريخي', 'مجاني')]),
  _Show('GlacierExpress', 'قطار غلاسير إكسبريس', 'switzerland', 'v1788074077/Glacier_Express.jpg', note: 'طوال العام', total: '2200 – 14000 ريال', rows: [('تذكرة قطار غلاسير إكسبريس', '525 – 900 ريال'), ('إطلالات جبل ماترهورن', 'مجاني'), ('تزلج في زيرمات', '320 – 750 ريال')]),
  _Show('alala', 'زيارة العلا', 'saudi', 'v1795266645/Visit_AlUla.jpg', note: 'أكتوبر – أبريل', total: '2200 – 8500 ريال', rows: [('مدائن صالح', '95 ريال'), ('جبال الحجر', 'مجاني – 45 ريال'), ('جولات صحراوية', '120 – 350 ريال')]),
];

const _kPlaceShow = [
  _Show('uae', 'الإمارات', 'uae', 'UAE.jpg'),
  _Show('italy', 'روما', 'italy', 'roma-logo.jpg', note: 'إيطاليا', total: 'الكولوسيوم · نافورة تريفي · المنتدى الروماني'),
  _Show('uk', 'لندن', 'uk', 'v1794957519/London.jpg', note: 'المملكة المتحدة', total: 'المتحف البريطاني · برج لندن · جسر البرج'),
  _Show('egypt', 'الأقصر', 'egypt', 'الأقصر.jpg', note: 'مصر', total: 'معبد الكرنك · وادي الملوك · معبد حتشبسوت'),
  _Show('switzerland', 'سويسرا', 'switzerland', 'v1788074385/Switzerland_logo.jpg'),
  _Show('india', 'الهند', 'india', 'India.jpg'),
  _Show('mexico', 'المكسيك', 'mexico', 'mexico_logo.jpg'),
  _Show('thailand', 'تايلاند', 'thailand', 'Thailand.jpg'),
  _Show('norway', 'النرويج', 'norway', 'v1795085323/norway.jpg'),
  _Show('brazil', 'البرازيل', 'brazil', 'Brazil.png'),
  _Show('spain', 'إسبانيا', 'spain', 'v1794006911/spain.jpg'),
  _Show('austria', 'النمسا', 'austria', 'v1795129995/austria.jpg'),
  _Show('vietnam', 'فيتنام', 'vietnam', 'Vietnam.jpg'),
];

const _kTrips = [
  (code: 'IST', city: 'إسطنبول', budget: '3,000 ريال', type: 'عائلية', nights: '5 ليالي'),
  (code: 'MLE', city: 'ماليه', budget: '12,000 ريال', type: 'شهر عسل', nights: '6 ليالي'),
  (code: 'TBS', city: 'تبليسي', budget: '4,000 ريال', type: 'شبابية', nights: '7 ليالي'),
  (code: 'KUL', city: 'كوالالمبور', budget: '6,000 ريال', type: 'عائلية', nights: '8 ليالي'),
  (code: 'CDG', city: 'باريس', budget: '10,000 ريال', type: 'شهر عسل', nights: '6 ليالي'),
];

/// يبدّل المحتوى كل فترة، ويوقف لو المستخدم مقلل الحركة أو الشاشة مو ظاهرة
mixin _AutoTurn<T extends StatefulWidget> on State<T> {
  Timer? _timer;

  Duration get every;
  void turn();

  void restartTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(every, (_) {
      if (!mounted || MediaQuery.of(context).disableAnimations || !TickerMode.valuesOf(context).enabled) return;
      if (!(ModalRoute.of(context)?.isCurrent ?? true)) return;
      turn();
    });
  }

  @override
  void initState() {
    super.initState();
    restartTimer();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

class _Rotator extends StatefulWidget {
  final List<_Show> items;
  final String unit;
  final ValueChanged<_Show> onOpen;

  const _Rotator({required this.items, this.unit = '', required this.onOpen});

  @override
  State<_Rotator> createState() => _RotatorState();
}

class _RotatorState extends State<_Rotator> with _AutoTurn {
  late List<_Show> _items = widget.items;
  int _at = 0;

  @override
  Duration get every => const Duration(seconds: 8);

  @override
  void initState() {
    super.initState();
    _dropLocked();
  }

  // الدول «قريباً» ما تطلع هنا
  Future<void> _dropLocked() async {
    try {
      final locked = {for (final c in await cachedCountries()) if (!c.isActive) c.slug};
      final open = widget.items.where((x) => !locked.contains(x.slug)).toList();
      if (mounted && open.isNotEmpty && open.length != _items.length) {
        setState(() {
          _items = open;
          _at = 0;
        });
      }
    } catch (_) {}
  }

  @override
  void turn() {
    final next = (_at + 1) % _items.length;
    precacheImage(CachedNetworkImageProvider(_items[next].photo), context, onError: (_, _) {}).then((_) {
      if (mounted && next < _items.length) setState(() => _at = next);
    });
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final x = _items[_at];
    return Container(
      height: x.rows.isEmpty ? 280 : 400,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: AppColors.brand.withValues(alpha: 0.45),
            blurRadius: 80,
            offset: const Offset(0, 40),
            spreadRadius: -40,
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20),
        child: Semantics(
          button: true,
          label: x.name,
          child: GestureDetector(
            onTap: () => widget.onOpen(x),
            child: Stack(fit: StackFit.expand, children: [
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 800),
                layoutBuilder: (now, old) => Stack(fit: StackFit.expand, children: [...old, ?now]),
                child: SfPhoto(key: ValueKey(x.ref), url: x.photo),
              ),
              if (x.rows.isEmpty) const DecoratedBox(decoration: BoxDecoration(gradient: kPhotoShade)),
              Positioned(
                left: 14,
                right: 14,
                bottom: 14,
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  AnimatedSwitcher(
                    duration: const Duration(milliseconds: 380),
                    child: KeyedSubtree(key: ValueKey(x.ref), child: x.rows.isEmpty ? _place(x) : _card(pal, x)),
                  ),
                  const SizedBox(height: 4),
                  _dots(),
                ]),
              ),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _place(_Show x) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (x.note.isNotEmpty) Text(x.note, style: AppText.eyebrow(AppColors.eyebrowOnPhoto)),
        Text(x.name, style: AppText.sans(size: 24, weight: FontWeight.w600, color: Colors.white, height: 1.4)),
        if (x.total.isNotEmpty) Text(x.total, style: AppText.small(Colors.white.withValues(alpha: 0.88))),
      ]);

  Widget _card(AppPalette pal, _Show x) => Container(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        decoration: BoxDecoration(color: pal.surface, borderRadius: BorderRadius.circular(16)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
            Expanded(child: Text(x.name, style: AppText.sans(size: 18, weight: FontWeight.w600, color: pal.brand))),
            Text(x.note.isNotEmpty ? x.note : widget.unit, style: AppText.sans(size: 12, color: pal.ink3)),
          ]),
          const SizedBox(height: 4),
          for (final (k, v) in x.rows)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 5),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: pal.line))),
              child: Row(children: [
                Expanded(child: Text(k, style: AppText.sans(size: 14, color: pal.ink))),
                Text(sfMoney(context, v), style: AppText.sans(size: 14, color: pal.ink2)),
              ]),
            ),
          if (x.total.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 10),
              child: Row(children: [
                Expanded(child: Text('التكلفة التقديرية', style: AppText.sans(size: 13, color: pal.ink3))),
                Text(sfMoney(context, x.total),
                    style: AppText.sans(size: 16, weight: FontWeight.w700, color: pal.accentInk)),
              ]),
            ),
        ]),
      );

  Widget _dots() => Row(children: [
        for (var i = 0; i < _items.length; i++)
          Semantics(
            button: true,
            selected: i == _at,
            label: _items[i].name,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                restartTimer();
                setState(() => _at = i);
              },
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 12),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 260),
                  width: i == _at ? 20 : 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: i == _at ? AppColors.accent : Colors.white.withValues(alpha: 0.75),
                    borderRadius: BorderRadius.circular(4),
                    boxShadow: const [BoxShadow(color: Color(0x59100628), blurRadius: 4)],
                  ),
                ),
              ),
            ),
          ),
      ]);
}

// ===== مثال خطة الذكاء الاصطناعي: الأيام تتبدل، وبعدها يوريك كيف التعديل =====

const _kAiDays = [
  (
    city: 'إسطنبول',
    ref: 'tyrkey_istanbul',
    img: 'Istanbul.jpg',
    title: 'آيا صوفيا والبازار',
    stops: [
      ('آيا صوفيا', 'معلم', 'event', 'HagiaSophia', false),
      ('البازار الكبير', 'سوق', 'event', 'GrandBazaar', false),
      ('إسكندر كباب', 'أكلة', 'recipe', 'iskender-kebab', false),
      ('بيير لوتي كافيه', 'مقهى', 'event', 'PierreLoti', false),
    ],
  ),
  (
    city: 'كابادوكيا',
    ref: 'turkey_cappadocia',
    img: 'Cappadocia.jpg',
    title: 'شروق فوق الوديان',
    stops: [
      ('مناطيد كابادوكيا', 'فعالية', 'event', 'CappadociaBalloons', false),
      ('متحف غوريمي المفتوح', 'متحف', '', '', false),
      ('مانتي', 'أكلة', 'recipe', 'manti', false),
      ('ستين الأناضول', 'مطعم', '', '', false),
    ],
  ),
  (
    city: 'أنطاليا',
    ref: 'turkey_antalya',
    img: 'Antalya.jpg',
    title: 'بحر وبلدة قديمة',
    stops: [
      ('البلدة القديمة كاليتشي', 'معلم', '', '', false),
      ('شلالات دودين', 'طبيعة', '', '', true),
      ('مطعم 7 محمد', 'مطعم', '', '', false),
      ('تلفريك أوليمبوس', 'طبيعة', '', '', true),
    ],
  ),
];

class _AiShowcase extends StatefulWidget {
  final VoidCallback onPlan;

  const _AiShowcase({required this.onPlan});

  @override
  State<_AiShowcase> createState() => _AiShowcaseState();
}

class _AiShowcaseState extends State<_AiShowcase> with _AutoTurn {
  int _day = 0;
  bool _edited = false;
  bool _touched = false; // اختار بنفسه؟ نوقف التبديل

  @override
  Duration get every => const Duration(milliseconds: 4600);

  @override
  void turn() {
    if (_touched) return;
    setState(() {
      if (_day < _kAiDays.length - 1) {
        _day++;
      } else if (!_edited) {
        _edited = true;
      } else {
        _edited = false;
        _day = 0;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final d = _kAiDays[_day];
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: Stack(children: [
        Positioned.fill(
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 700),
            layoutBuilder: (now, old) => Stack(fit: StackFit.expand, children: [...old, ?now]),
            child: SfPhoto(key: ValueKey(d.img), url: '$_cdn/${d.img}'),
          ),
        ),
        const Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [Color(0xE61A0846), Color(0x801A0846)],
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 26, 16, 16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('خطة بالذكاء الاصطناعي', style: AppText.sans(size: 13, weight: FontWeight.w600, color: AppColors.eyebrowOnPhoto)),
            const SizedBox(height: 6),
            Text.rich(
              const TextSpan(children: [
                TextSpan(text: 'اختر الدولة،\n'),
                TextSpan(text: 'وكل يوم يجيك مرتب', style: TextStyle(color: AppColors.accentOnPurple)),
              ]),
              style: AppText.sans(size: 24, weight: FontWeight.w600, color: Colors.white, height: 1.45),
            ),
            const SizedBox(height: 8),
            Text(
              'وين تروح، وش تاكل، ووش تجرب، من محتوى سفرة نفسه. وإذا ما عجبك يوم، اكتب له وش تبي ويعدله.',
              style: AppText.body(Colors.white.withValues(alpha: 0.9)),
            ),
            const SizedBox(height: 18),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: pal.surface, borderRadius: BorderRadius.circular(18)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Row(children: [
                  Expanded(child: Text('خطتك لتركيا', style: AppText.h3(pal.brand))),
                  SfPill('مثال'),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  for (var i = 0; i < _kAiDays.length; i++) ...[
                    if (i > 0) const SizedBox(width: 8),
                    Expanded(child: _tab(pal, i)),
                  ],
                ]),
                const SizedBox(height: 14),
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 300),
                  child: ConstrainedBox(
                    key: ValueKey(_day),
                    constraints: const BoxConstraints(minHeight: 262),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      Text(d.title, style: AppText.sans(size: 16, weight: FontWeight.w700, color: pal.ink)),
                      const SizedBox(height: 4),
                      for (final s in d.stops) _stop(pal, s),
                    ]),
                  ),
                ),
                _askBar(pal),
              ]),
            ),
            const SizedBox(height: 14),
            SfTakeoffButton(label: 'رتّب رحلتي', onTap: widget.onPlan),
          ]),
        ),
      ]),
    );
  }

  Widget _tab(AppPalette pal, int i) {
    final on = i == _day;
    return Semantics(
      button: true,
      selected: on,
      child: Material(
        color: on ? AppColors.accent : Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: on ? AppColors.accent : pal.line, width: 1.5),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => setState(() {
            _touched = true;
            _edited = false;
            _day = i;
          }),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 4),
            child: Column(children: [
              Text('اليوم ${i + 1}', style: AppText.sans(size: 12, color: on ? AppColors.ink : pal.ink3)),
              Text(_kAiDays[i].city,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppText.sans(size: 14, weight: FontWeight.w700, color: on ? AppColors.ink : pal.ink)),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _stop(AppPalette pal, (String, String, String, String, bool) s) {
    final gone = _edited && s.$5;
    return AnimatedSize(
      duration: const Duration(milliseconds: 360),
      curve: Curves.easeInOut,
      alignment: Alignment.topCenter,
      child: gone
          ? const SizedBox(width: double.infinity)
          : InkWell(
              onTap: s.$3.isEmpty ? null : () => openSiteCard(context, s.$3, s.$4),
              child: Container(
                constraints: const BoxConstraints(minHeight: 56),
                decoration: BoxDecoration(border: Border(bottom: BorderSide(color: pal.line))),
                child: Row(children: [
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(s.$1,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppText.sans(size: 15, weight: FontWeight.w600, color: pal.ink, height: 1.4)),
                        Text(s.$2, style: AppText.sans(size: 12, color: pal.ink3, height: 1.4)),
                      ],
                    ),
                  ),
                  if (s.$3.isNotEmpty)
                    Text(s.$3 == 'recipe' ? 'الوصفة' : 'التفاصيل',
                        style: AppText.sans(size: 13, weight: FontWeight.w700, color: pal.accentInk)),
                ]),
              ),
            ),
    );
  }

  Widget _askBar(AppPalette pal) {
    return Semantics(
      button: true,
      label: 'شوف كيف تعدّل الخطة: خل اليوم الثالث أهدى',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: () => setState(() {
          _touched = true;
          _edited = !_edited || _day != 2;
          _day = 2;
        }),
        child: Container(
          constraints: const BoxConstraints(minHeight: 54),
          padding: const EdgeInsetsDirectional.fromSTEB(14, 6, 6, 6),
          decoration: BoxDecoration(
            color: _edited ? const Color(0xFF2F9E62).withValues(alpha: 0.14) : pal.surface2,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _edited ? Colors.transparent : AppColors.accent, width: 1.5),
          ),
          child: Row(children: [
            Expanded(
              child: Text(
                _edited ? 'تم، خففت اليوم الثالث وشلت الشلالات والتلفريك' : 'خل اليوم الثالث أهدى',
                style: AppText.sans(size: 14, color: pal.ink, height: 1.5),
              ),
            ),
            if (!_edited)
              Container(
                height: 40,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                alignment: Alignment.center,
                decoration: BoxDecoration(color: AppColors.accent, borderRadius: BorderRadius.circular(10)),
                child: Text('عدّل', style: AppText.sans(size: 14, weight: FontWeight.w700, color: AppColors.ink)),
              ),
          ]),
        ),
      ),
    );
  }
}

// ===== البحث الذكي: دول ومدن ووصفات وفعاليات وأنت تكتب (مثل الرئيسية بالموقع) =====

class _Hit {
  final String type, ref, name, sub, img, path, slug;
  final Country? country;
  final List<String> words, countryWords;
  final bool main;

  const _Hit(this.type, this.ref, this.name, this.sub, this.img,
      {this.path = '', this.slug = '', this.country, required this.words, this.countryWords = const [], this.main = true});
}

class SiteSearchScreen extends StatefulWidget {
  const SiteSearchScreen({super.key});

  @override
  State<SiteSearchScreen> createState() => _SiteSearchScreenState();
}

class _SiteSearchScreenState extends State<SiteSearchScreen> {
  final _q = TextEditingController();
  final Map<String, List<_Hit>> _data = {'country': [], 'city': [], 'recipe': [], 'event': []};
  final Set<String> _failed = {};
  int _loading = 0;

  static const _titles = {'country': 'الدول', 'city': 'المدن', 'recipe': 'الوصفات', 'event': 'الفعاليات'};
  static final _emoji = RegExp(r'[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]', unicode: true);

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _q.dispose();
    super.dispose();
  }

  Future<void> _part(String type, Future<void> Function() job) async {
    setState(() {
      _loading++;
      _failed.remove(type);
    });
    try {
      await job();
    } catch (_) {
      _failed.add(type);
    }
    if (mounted) setState(() => _loading--);
  }

  void _load() {
    _part('country', () async {
      _data['country'] = [
        for (final c in await cachedCountries())
          _Hit('country', c.slug, c.name, c.isActive ? 'دولة' : 'قريباً على سفرة', c.imageUrl,
              slug: c.slug, country: c, words: [...searchWords(c.name), c.slug]),
      ];
    });
    for (final type in const ['recipe', 'event']) {
      _part(type, () async {
        final cards = await SiteContent.cards(type);
        final locked = {
          for (final c in await cachedCountries())
            if (!c.isActive) SiteContent.plainCountry(c.name),
        };
        _data[type] = [
          for (final e in cards.entries)
            if (!locked.contains(SiteContent.plainCountry(e.value['country'] ?? '')))
              _Hit(
                type,
                e.key,
                (e.value['title'] ?? '').split(RegExp(r'\s+[–-]\s+')).first.trim(),
                (e.value['country'] ?? '').replaceAll(_emoji, '').trim(),
                resolveImageUrl(e.value['img'] ?? ''),
                words: searchWords(e.value['title'] ?? ''),
                countryWords: searchWords(e.value['country'] ?? ''),
                main: type == 'event' || e.value['region'] == 'main-foods',
              ),
        ];
      });
    }
    _part('city', () async {
      void take() => _data['city'] = [
            for (final c in SiteCities.all)
              _Hit('city', c.ref, c.name, 'مدينة في ${c.country}', resolveImageUrl(c.img),
                  path: c.path, slug: c.country, words: c.words, countryWords: searchWords(c.country)),
          ];
      await loadSiteCities(onMore: () {
        take();
        if (mounted) setState(() {});
      });
      take();
    });
  }

  // كل كلمة كتبها لازم تلقى لها كلمة تبدأ فيها (أو تحتويها)؛ الأقرب للاسم أول
  static double _score(_Hit h, List<String> q) {
    if (h.words.isEmpty) return -1;
    var s = 0.0;
    for (final w in q) {
      if (h.words.first == w) {
        s += 0;
      } else if (h.words.any((x) => x.startsWith(w))) {
        s += h.words.first.startsWith(w) ? 1 : 2;
      } else if (w.length > 2 && h.words.any((x) => x.contains(w))) {
        s += 4;
      } else if (h.countryWords.any((x) => x.startsWith(w))) {
        s += 6;
      } else {
        return -1;
      }
    }
    return s + (h.main ? 0 : .5);
  }

  List<(String, double, List<_Hit>)> _find() {
    final q = searchWords(_q.text);
    if (q.isEmpty || q.join().length < 2) return const [];
    final groups = <(String, double, List<_Hit>)>[];
    for (final e in _data.entries) {
      var hits = [for (final h in e.value) (_score(h, q), h)].where((x) => x.$1 >= 0).toList();
      if (hits.isEmpty) continue;
      // لو فيه مدينة بنفس الاسم، ما نخلطها بمدن دولة اسمها قريب
      if (e.key == 'city' && hits.any((x) => x.$1 < 6)) {
        hits = hits.where((x) => x.$1 < 6 || q.any(x.$2.countryWords.contains)).toList();
      }
      hits.sort((a, b) => a.$1.compareTo(b.$1));
      groups.add((e.key, hits.first.$1, [for (final h in hits.take(e.key == 'country' ? 3 : 5)) h.$2]));
    }
    // لو أقرب نتيجة وصفة أو فعالية، قسمها يطلع أول
    final order = _titles.keys.toList();
    groups.sort((a, b) {
      final d = a.$2.compareTo(b.$2);
      return d != 0 ? d : order.indexOf(a.$1) - order.indexOf(b.$1);
    });
    return groups;
  }

  void _open(_Hit h) {
    FocusManager.instance.primaryFocus?.unfocus();
    if (h.type != 'country') {
      openSiteCard(context, h.type, h.ref, path: h.path, country: h.type == 'city' ? h.slug : '');
      return;
    }
    if (!h.country!.isActive) {
      SfToast.show(context, '${h.name} قريباً في سفرة');
      return;
    }
    Navigator.push(context, MaterialPageRoute(builder: (_) => CountryDetailsScreen(country: h.country!)));
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final groups = _find();
    final typed = _q.text.trim();
    Widget? message;
    if (groups.isEmpty) {
      message = typed.length < 2
          ? const SfMessage('اكتب اسم دولة أو مدينة أو أكلة أو فعالية.')
          : _loading > 0
              ? const SfMessage('ندور لك…', loading: true)
              : _failed.isNotEmpty
                  ? Column(mainAxisSize: MainAxisSize.min, children: [
                      const SfMessage('تعذر البحث، تأكد من اتصالك.'),
                      OutlinedButton(onPressed: _load, child: const Text('حاول مرة ثانية')),
                    ])
                  : SfMessage('ما لقينا «$typed». جرّب اسم دولة أو مدينة أو أكلة ثانية.');
    }
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: pal.bg,
        appBar: AppBar(
          backgroundColor: pal.bg,
          foregroundColor: pal.ink,
          surfaceTintColor: Colors.transparent,
          titleSpacing: 0,
          toolbarHeight: 72,
          title: Padding(
            padding: const EdgeInsetsDirectional.only(end: 18),
            child: TextField(
              controller: _q,
              autofocus: true,
              onChanged: (_) => setState(() {}),
              textInputAction: TextInputAction.search,
              onSubmitted: (_) {
                if (groups.isNotEmpty) _open(groups.first.$3.first);
              },
              style: AppText.sans(size: 16, color: pal.ink),
              decoration: InputDecoration(
                hintText: 'دولة، مدينة، أكلة أو فعالية',
                isDense: true,
                suffixIcon: typed.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'مسح',
                        icon: Icon(Icons.close, size: 20, color: pal.ink3),
                        onPressed: () => setState(_q.clear),
                      ),
              ),
            ),
          ),
        ),
        body: message != null
            ? Align(alignment: Alignment.topCenter, child: message)
            : ListView(
                padding: const EdgeInsets.fromLTRB(18, 8, 18, 32),
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                children: [
                  for (final (type, _, hits) in groups) ...[
                    Padding(
                      padding: const EdgeInsets.only(top: 14, bottom: 6),
                      child: Text(_titles[type]!, style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.accentInk)),
                    ),
                    for (final h in hits) _row(pal, h),
                  ],
                  if (_loading > 0) const SfMessage('', loading: true),
                ],
              ),
      ),
    );
  }

  Widget _row(AppPalette pal, _Hit h) {
    final locked = h.country != null && !h.country!.isActive;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => _open(h),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Opacity(
          opacity: locked ? 0.55 : 1,
          child: Row(children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: SizedBox(width: 56, height: 56, child: SfPhoto(url: locked ? '' : sfThumb(h.img, 200))),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(h.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppText.sans(size: 16, weight: FontWeight.w600, color: pal.ink, height: 1.45)),
                if (h.sub.isNotEmpty) Text(h.sub, style: AppText.sans(size: 13, color: pal.ink3)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}
