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

  const Country({
    required this.name,
    required this.continent,
    required this.imageUrl,
    this.description = '',
    this.slug = '',
  });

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
    _countriesFuture = fetchCountries();
  }

  void _openCountry(Country country) {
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
                  SfPhoto(url: country.imageUrl),
                  const DecoratedBox(decoration: BoxDecoration(gradient: kPhotoShade)),
                  Positioned(
                    top: 10,
                    left: 10,
                    child: SfSaveButton(
                      saved: isFav,
                      size: 40,
                      onTap: () => _toggleFavorite(ctx),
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
          ),
        );
      },
    );
  }
}
