import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'app_colors.dart';
import 'countries_screen.dart' show Country, cachedCountries;
import 'country_details_screen.dart';
import 'main_navigation.dart' show AppConfig;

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
          _Hero(onSearch: () => _go(1), onPlan: () => _go(4), onCountries: () => _go(1)),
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
                          _DestCard(name: c.name, image: c.imageUrl, onTap: () => _openCountry(c)),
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
                  image: '$_cdn/UAE.jpg',
                  link: 'تصفح الدول',
                  onTap: () => _go(1),
                ),
                const SizedBox(height: 36),
                _Feature(
                  eyebrow: '02 — الوصفات',
                  title: 'اطبخ أكل البلد',
                  subtitle: 'قبل لا تسافر له',
                  body: 'أكثر من 1,150 وصفة بمقادير شخص واحد: مكونات، بهارات، صوصات، وخطوات واضحة.',
                  image: 'https://sofrh.vercel.app/img/Yemeni%20Mandi.jpeg',
                  link: 'كل الوصفات',
                  onTap: () => _go(3),
                ),
                const SizedBox(height: 36),
                _Feature(
                  eyebrow: '03 — الفعاليات',
                  title: 'اعرف وش يصير',
                  subtitle: 'ومتى، وكم يكلّف',
                  body: 'مواسم ومهرجانات وسفاري وشواطئ. لكل فعالية موقعها ومدتها وطقسها وأقرب مطار، وتكلفة تقديرية بالريال.',
                  image: 'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_1200,c_limit/v1795266992/Al-Soudah_Season.jpg',
                  link: 'كل الفعاليات',
                  onTap: () => _go(2),
                ),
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
              Row(
                children: [
                  _PillButton(label: 'خطط رحلتك', filled: true, onTap: onPlan),
                  const SizedBox(width: 10),
                  _PillButton(label: 'تصفح الدول', filled: false, onTap: onCountries),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _GlassSearch extends StatelessWidget {
  final VoidCallback onSubmit;

  const _GlassSearch({required this.onSubmit});

  @override
  Widget build(BuildContext context) {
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
                onSubmitted: (_) => onSubmit(),
                textInputAction: TextInputAction.search,
                style: AppText.sans(size: 14, color: AppColors.ink),
                decoration: InputDecoration(
                  hintText: 'وين ودك تسافر؟',
                  hintStyle: AppText.sans(size: 14, color: const Color(0xFF6B5F86)),
                  filled: true,
                  fillColor: Colors.white.withValues(alpha: 0.94),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: BorderSide.none,
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: BorderSide.none,
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: const BorderSide(color: AppColors.accent, width: 2),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          Semantics(
            button: true,
            label: 'بحث',
            child: Material(
              color: AppColors.accent,
              borderRadius: BorderRadius.circular(10),
              child: InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: onSubmit,
                child: const SizedBox(
                  width: 46,
                  height: 44,
                  child: Icon(Icons.search, color: AppColors.ink, size: 20),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PillButton extends StatelessWidget {
  final String label;
  final bool filled;
  final VoidCallback onTap;

  const _PillButton({
    required this.label,
    required this.filled,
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
          padding: const EdgeInsets.symmetric(horizontal: 20),
          alignment: Alignment.center,
          child: Text(
            label,
            style: AppText.button(filled ? AppColors.ink : Colors.white),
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
      ['300+', 'فعالية'],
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
    return CachedNetworkImage(
      imageUrl: url,
      fit: BoxFit.cover,
      width: double.infinity,
      height: double.infinity,
      placeholder: (_, _) => Container(color: AppColors.imagePlaceholder),
      errorWidget: (_, _, _) => Container(color: AppColors.imagePlaceholder),
    );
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
  final String image;
  final String link;
  final VoidCallback onTap;

  const _Feature({
    required this.eyebrow,
    required this.title,
    required this.subtitle,
    required this.body,
    required this.image,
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
        GestureDetector(
          onTap: onTap,
          child: Container(
            height: 260,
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
              child: _Photo(url: image),
            ),
          ),
        ),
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

class _BoardingPass extends StatelessWidget {
  const _BoardingPass();

  @override
  Widget build(BuildContext context) {
    const purple = AppColors.brand;
    const muted = Color(0xFF6B5F86);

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
              Text(v, style: AppText.sans(size: 13, weight: FontWeight.w600, color: AppColors.ink)),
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
                            child: Image.network(kLogoUrl, height: 26),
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
                          code('IST', 'إسطنبول', CrossAxisAlignment.end),
                        ],
                      ),
                      const SizedBox(height: 14),
                      const Divider(height: 1, color: AppColors.line),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          info('BUDGET', '3,000 ريال'),
                          info('TYPE', 'عائلية'),
                          info('DAYS', '5 أيام'),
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
          Image.network(kLogoUrl, height: 64),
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
                      Text(_code,
                          textDirection: TextDirection.ltr,
                          style: AppText.mono(size: 17, weight: FontWeight.w700, color: Colors.white, letterSpacing: 1.6)),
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
