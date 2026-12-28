import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'app_colors.dart';
import 'city.dart';
import 'favorites_store.dart' show FavoriteBookmark;
import 'image_url.dart';

class CitiesSection extends StatefulWidget {
  final String countrySlug;
  final String countryName;

  const CitiesSection({super.key, required this.countrySlug, this.countryName = ''});

  @override
  State<CitiesSection> createState() => _CitiesSectionState();
}

class _CitiesSectionState extends State<CitiesSection> {
  Future<List<City>>? _future;

  @override
  void initState() {
    super.initState();
    if (widget.countrySlug.isNotEmpty) {
      _future = fetchCities(widget.countrySlug);
    }
  }

  @override
  Widget build(BuildContext context) {
    final future = _future;
    if (future == null) return const SizedBox.shrink();

    return FutureBuilder<List<City>>(
      future: future,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const SfMessage('نجهّز لك المدن…', loading: true);
        }
        if (snapshot.hasError) {
          return const SfMessage('تعذر تحميل المدن');
        }

        final cities = snapshot.data ?? [];
        if (cities.isEmpty) return const SizedBox.shrink();

        return Padding(
          padding: const EdgeInsets.fromLTRB(18, 20, 18, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SfSectionTitle(
                number: '01 — المدن',
                title: 'وين تروح؟',
                count: '${cities.length}',
              ),
              const SizedBox(height: 20),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: EdgeInsets.zero,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 14,
                  crossAxisSpacing: 14,
                  mainAxisExtent: 226,
                ),
                itemCount: cities.length,
                itemBuilder: (context, i) => CityCard(city: cities[i], countryName: widget.countryName),
              ),
            ],
          ),
        );
      },
    );
  }
}

class CityCard extends StatelessWidget {
  final City city;
  final String countryName;

  const CityCard({super.key, required this.city, this.countryName = ''});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Semantics(
      button: true,
      label: city.arabicName,
      child: Material(
        color: pal.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: pal.line),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (context) => CityDetailsScreen(city: city, countryName: countryName),
              ),
            );
          },
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  height: 130,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: SfPhoto(url: sfThumb(city.imageUrl, 480)),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(4, 10, 4, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        city.arabicName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppText.sans(size: 15, weight: FontWeight.w600, color: pal.brand),
                      ),
                      if (city.englishName.isNotEmpty)
                        Text(
                          city.englishName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppText.sans(size: 13, color: pal.ink3),
                        ),
                      const SizedBox(height: 2),
                      Text(
                        'التفاصيل ←',
                        style: AppText.sans(size: 13, weight: FontWeight.w700, color: pal.accentInk),
                      ),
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

class CityDetailsScreen extends StatelessWidget {
  final City city;
  final String countryName;

  const CityDetailsScreen({super.key, required this.city, this.countryName = ''});

  static final _emoji = RegExp(r'[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]', unicode: true);
  static String _clean(String t) => t.replaceAll(_emoji, '').replaceAll(RegExp(r'\s+'), ' ').trim();

  /// 📍 يفتح المكان في خرائط قوقل: اسم المكان (عربي + إنجليزي) + المدينة + الدولة
  Future<void> _openMap(String item) async {
    final place = _clean(item).split(RegExp(r'\s+[–-]\s+')).where((x) => x.isNotEmpty).join(' ');
    final cityPart = city.englishName.isNotEmpty ? city.englishName : city.arabicName;
    final parts = countryName.split(' – ');
    final countryEn = parts.length > 1 ? parts.last.trim() : countryName.trim();
    final query = [place, cityPart, countryEn].where((x) => x.isNotEmpty).join(', ');
    await launchUrl(
      Uri.parse('https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}'),
      mode: LaunchMode.externalApplication,
    );
  }

  Widget _section(BuildContext context, String number, String title, List<String> items) {
    if (items.isEmpty) return const SizedBox.shrink();
    final pal = AppPalette.of(context);

    return Padding(
      padding: const EdgeInsets.fromLTRB(18, 32, 18, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SfSectionTitle(number: number, title: title, count: '${items.length}'),
          const SizedBox(height: 16),
          Container(
            decoration: BoxDecoration(
              color: pal.surface,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: pal.line),
            ),
            child: Column(
              children: [
                for (var i = 0; i < items.length; i++)
                  InkWell(
                    onTap: () => _openMap(items[i]),
                    child: Container(
                      width: double.infinity,
                      constraints: const BoxConstraints(minHeight: 48),
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      decoration: BoxDecoration(
                        border: i == items.length - 1
                            ? null
                            : Border(bottom: BorderSide(color: pal.line)),
                      ),
                      child: Row(children: [
                        Expanded(child: Text(items[i], style: AppText.body(pal.ink))),
                        const SizedBox(width: 8),
                        Icon(Icons.location_on_outlined, size: 18, color: AppColors.accent),
                      ]),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: ListView(
          padding: EdgeInsets.zero,
          children: [
            SfPageHero(
              image: city.imageUrl,
              thumb: sfThumb(city.imageUrl, 480),
              underNav: !SfHeroBar.isStandalone(context),
              leading: SfHeroBar(
                trailing: FavoriteBookmark(
                    type: 'city', id: Future.value(city.slug), name: city.name, img: city.imageUrl),
              ),
              eyebrow: city.englishName.isEmpty ? 'مدينة' : city.englishName,
              title: city.arabicName,
            ),
            if (city.description.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 0, 18, 0),
                child: Text(city.description, style: AppText.sans(size: 15, color: pal.ink2, height: 1.8)),
              ),
            _section(context, '01 — المعالم', 'المعالم التاريخية', city.historic),
            _section(context, '02 — المطاعم', 'وين تاكل', city.restaurants),
            _section(context, '03 — المقاهي', 'وين تتقهوى', city.cafes),
            _section(context, '04 — الفعاليات', 'وش تسوي', city.activities),
            const SizedBox(height: 36),
          ],
        ),
      ),
    );
  }
}
