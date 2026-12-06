import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'country_details_screen.dart';
import 'image_url.dart';
import 'favorites_store.dart';
import 'user_session.dart';

String normalizeArabic(String text) {
  return text
      .replaceAll(RegExp(r'[أإآا]'), 'ا')
      .replaceAll(RegExp(r'[ةه]'), 'ه')
      .replaceAll(RegExp(r'[يىئ]'), 'ي')
      .replaceAll(RegExp(r'[ؤو]'), 'و')
      .replaceAll(RegExp(r'[\u064B-\u065F]'), '');
}

class Country {
  final String name;
  final String continent;
  final String imageUrl;
  final String description;
  final String slug;
  final String status;

  const Country({
    required this.name,
    required this.continent,
    required this.imageUrl,
    this.description = '',
    this.slug = '',
    this.status = 'active',
  });

  bool get isActive => status == 'active';

  Country withStatus(CountryStatus? info) {
    if (info == null) return this;
    final image = info.isActive && info.imageUrl.isNotEmpty ? info.imageUrl : imageUrl;
    return Country(
      name: name,
      continent: continent,
      imageUrl: image,
      description: description,
      slug: slug,
      status: info.status,
    );
  }

  factory Country.fromJson(Map<String, dynamic> json) {
    final rawSlug = (json['slug'] ?? '').toString().trim();
    final imageUrl = (json['image_url'] ?? '').toString();
    return Country(
      name: (json['name'] ?? '').toString(),
      continent: (json['continent'] ?? '').toString(),
      imageUrl: resolveImageUrl(imageUrl),
      description: (json['description'] ?? '').toString(),
      slug: rawSlug.isNotEmpty ? rawSlug : _slugFromImageUrl(imageUrl),
    );
  }

  static String _slugFromImageUrl(String imageUrl) {
    if (imageUrl.isEmpty) return '';
    final filename = imageUrl.split('/').last;
    final noExt = filename.contains('.')
        ? filename.substring(0, filename.lastIndexOf('.'))
        : filename;
    return noExt
        .replaceAll(RegExp(r'[-_]?(flag|logo)$', caseSensitive: false), '')
        .replaceAll(' ', '-')
        .toLowerCase();
  }
}

Future<List<Country>> fetchCountries() async {
  final response = await http.get(
    Uri.parse('https://sofrh-1.onrender.com/countries'),
  );

  if (response.statusCode == 200) {
    final List<dynamic> data = jsonDecode(utf8.decode(response.bodyBytes));
    return data.map((item) => Country.fromJson(item)).toList();
  } else {
    throw Exception('فشل تحميل الدول');
  }
}

class CountryStatus {
  final String status;
  final String imageUrl;

  const CountryStatus(this.status, this.imageUrl);

  bool get isActive => status == 'active';
}

const String kSoonImage =
    'https://res.cloudinary.com/dqe6mmkzz/image/upload/v1792593486/soon.png';
const String kUpgradeImage =
    'https://res.cloudinary.com/dqe6mmkzz/image/upload/v1793163185/Upgrade.jpg';

Future<Map<String, CountryStatus>> fetchCountryStatuses() async {
  try {
    final response = await http.get(
      Uri.parse('https://sofrh-1.onrender.com/countries/status'),
    );
    if (response.statusCode != 200) return {};
    final data = jsonDecode(utf8.decode(response.bodyBytes));
    if (data is! List) return {};
    final result = <String, CountryStatus>{};
    for (final item in data.whereType<Map>()) {
      final id = (item['id'] ?? '').toString();
      if (id.isEmpty) continue;
      result[id] = CountryStatus(
        (item['status'] ?? 'active').toString(),
        resolveImageUrl((item['image_url'] ?? '').toString()),
      );
    }
    return result;
  } catch (_) {
    return {};
  }
}

Future<List<Country>>? _countriesCache;

void clearCountriesCache() => _countriesCache = null;

Future<List<Country>> cachedCountries() {
  return _countriesCache ??= Future.wait([
    fetchCountries(),
    fetchCountryStatuses(),
  ]).then((results) {
    final countries = results[0] as List<Country>;
    final statuses = results[1] as Map<String, CountryStatus>;
    final merged = countries.map((c) => c.withStatus(statuses[c.slug])).toList();
    merged.sort((a, b) {
      if (a.isActive != b.isActive) return a.isActive ? -1 : 1;
      return 0;
    });
    return merged;
  }).catchError((Object e) {
    _countriesCache = null;
    throw e;
  });
}

Future<Set<String>> hiddenCountryNames() async {
  try {
    final countries = await cachedCountries();
    return countries
        .where((c) => !c.isActive)
        .map((c) => normalizeArabic(c.name.trim()))
        .toSet();
  } catch (_) {
    return <String>{};
  }
}

class CountriesScreen extends StatefulWidget {
  const CountriesScreen({super.key});

  @override
  State<CountriesScreen> createState() => _CountriesScreenState();
}

class _CountriesScreenState extends State<CountriesScreen> {
  String _searchQuery = '';
  String _selectedContinent = 'الكل';

  final List<String> _continents = [
    'الكل',
    'أفريقيا',
    'آسيا',
    'أوروبا',
    'أمريكا الشمالية',
    'أمريكا الجنوبية',
    'أوقيانوسيا',
  ];

  late Future<List<Country>> _countriesFuture;

  @override
  void initState() {
    super.initState();
    _countriesFuture = cachedCountries();
  }

  void _openCountry(Country country) {
    if (!country.isActive) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(country.status == 'in_development'
              ? '${country.name} قيد التطوير، ترجع لك قريب'
              : '${country.name} قريباً في سفرة'),
        ),
      );
      return;
    }
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => CountryDetailsScreen(country: country),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: FutureBuilder<List<Country>>(
        future: _countriesFuture,
        builder: (context, snapshot) {
          final all = snapshot.data ?? [];
          final filtered = all.where((country) {
            final matchesSearch = normalizeArabic(country.name)
                .contains(normalizeArabic(_searchQuery));
            final matchesContinent = _selectedContinent == 'الكل' ||
                country.continent == _selectedContinent;
            return matchesSearch && matchesContinent;
          }).toList();

          Widget? message;
          if (snapshot.connectionState == ConnectionState.waiting) {
            message = const SfMessage('نجهّز لك الدول…', loading: true);
          } else if (snapshot.hasError) {
            message = const SfMessage('تعذر تحميل الدول. تأكد من الإنترنت وجرّب مرة ثانية.');
          } else if (filtered.isEmpty) {
            message = const SfMessage('ما لقينا دولة بهالاسم. جرّب اسم ثاني أو قارة ثانية.');
          }

          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: SfPageHero(
                  image: '${kSiteImg}Socotra_Island.jpeg',
                  eyebrow: 'الدول / ${all.isEmpty ? 194 : all.length}',
                  title: 'اكتشف العالم، دولة دولة',
                  subtitle: 'اختر قارة، أو ابحث باسم الدولة.',
                  searchHint: 'ابحث عن دولة',
                  onSearch: (value) => setState(() => _searchQuery = value),
                ),
              ),
              SliverToBoxAdapter(
                child: SfFilterChips(
                  labels: _continents,
                  selected: _continents.indexOf(_selectedContinent),
                  onSelect: (i) => setState(() => _selectedContinent = _continents[i]),
                ),
              ),
              const SliverToBoxAdapter(child: SizedBox(height: 20)),
              if (message != null)
                SliverToBoxAdapter(child: message)
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(18, 0, 18, 36),
                  sliver: SliverGrid(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      mainAxisExtent: 240,
                    ),
                    delegate: SliverChildBuilderDelegate(
                      (context, index) {
                        final country = filtered[index];
                        return CountryCard(
                          country: country,
                          onTap: () => _openCountry(country),
                        );
                      },
                      childCount: filtered.length,
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class CountryCard extends StatelessWidget {
  final Country country;
  final VoidCallback? onTap;

  const CountryCard({super.key, required this.country, this.onTap});

  Future<void> _toggleFavorite(BuildContext context) async {
    // ① تحقق من تسجيل الدخول أولاً
    final loggedIn = await UserSession.isLoggedIn();
    if (!context.mounted) return;
    if (!loggedIn) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('سجّل دخولك أول عشان تحفظ')),
      );
      return;
    }
    // ② تحقق من وجود slug (يتعبّأ في قاعدة البيانات)
    if (country.slug.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تعذر حفظ هذي الدولة')),
      );
      return;
    }
    final email = await UserSession.getUserEmail() ?? '';
    final err = await FavoritesStore.instance.toggle(
      type: 'country',
      id: country.slug,
      name: country.name,
      img: country.imageUrl,
      email: email,
    );
    if (err != null && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: FavoritesStore.instance,
      builder: (ctx, _) {
        final isFav =
            FavoritesStore.instance.isFavorite('country', country.slug);
        return Semantics(
          button: true,
          label: country.name,
          child: GestureDetector(
            onTap: onTap,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  SfPhoto(
                    url: country.isActive
                        ? country.imageUrl
                        : (country.status == 'in_development' ? kUpgradeImage : kSoonImage),
                  ),
                  const DecoratedBox(decoration: BoxDecoration(gradient: kPhotoShade)),
                  if (country.isActive)
                    Positioned(
                      top: 10,
                      left: 10,
                      child: SfSaveButton(
                        saved: isFav,
                        size: 40,
                        onTap: () => _toggleFavorite(ctx),
                      ),
                    )
                  else
                    Positioned(
                      top: 10,
                      right: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppColors.ink.withValues(alpha: 0.75),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          country.status == 'in_development' ? 'قيد التطوير' : 'قريباً',
                          style: AppText.sans(size: 12, weight: FontWeight.w600, color: AppColors.accentOnPurple),
                        ),
                      ),
                    ),
                  Positioned(
                    bottom: 14,
                    right: 14,
                    left: 14,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          country.name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: AppText.h3(Colors.white),
                        ),
                        if (country.continent.isNotEmpty)
                          Text(
                            country.continent,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppText.sans(
                              size: 12,
                              color: Colors.white.withValues(alpha: 0.8),
                            ),
                          ),
                        if (country.isActive) Text(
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
          ),
        );
      },
    );
  }
}
