import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'city.dart';

class CitiesSection extends StatefulWidget {
  final String countrySlug;

  const CitiesSection({super.key, required this.countrySlug});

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
                itemBuilder: (context, i) => CityCard(city: cities[i]),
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

  const CityCard({super.key, required this.city});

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
                builder: (context) => CityDetailsScreen(city: city),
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
                    child: SfPhoto(url: city.imageUrl),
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

  const CityDetailsScreen({super.key, required this.city});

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
                  Container(
                    width: double.infinity,
                    constraints: const BoxConstraints(minHeight: 48),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(
                      border: i == items.length - 1
                          ? null
                          : Border(bottom: BorderSide(color: pal.line)),
                    ),
                    child: Text(items[i], style: AppText.body(pal.ink)),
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
              underNav: false,
              eyebrow: city.englishName.isEmpty ? 'مدينة' : city.englishName,
              title: city.arabicName,
              leading: const Align(
                alignment: AlignmentDirectional.centerStart,
                child: SfBackButton(),
              ),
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
