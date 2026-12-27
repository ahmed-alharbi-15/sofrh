import 'dart:convert';
import 'package:http/http.dart' as http;
import 'favorites_service.dart' show SiteContent;

/// يبني رابط صورة المدينة. يقبل مسار نسبي (/img/...) أو رابط كامل،
/// ويرمّز المسافات والحروف العربية.
String cityImageUrl(String raw) {
  final path = raw.trim();
  if (path.isEmpty) return '';
  if (path.startsWith('http')) {
    return path.contains('%') ? path : Uri.encodeFull(path);
  }
  final normalized = path.startsWith('/') ? path : '/$path';
  return Uri.encodeFull('https://sofrh.vercel.app$normalized');
}

/// الحقول في الباك إند نص واحد مفصول بـ |
List<String> _splitList(dynamic value) {
  if (value == null) return [];
  return value
      .toString()
      .split('|')
      .map((e) => e.trim())
      .where((e) => e.isNotEmpty)
      .toList();
}

class City {
  final int id;
  final String slug;
  final String name;
  final String imageUrl;
  final String description;
  final List<String> historic;
  final List<String> restaurants;
  final List<String> cafes;
  final List<String> activities;

  const City({
    required this.id,
    required this.slug,
    required this.name,
    required this.imageUrl,
    required this.description,
    required this.historic,
    required this.restaurants,
    required this.cafes,
    required this.activities,
  });

  factory City.fromJson(Map<String, dynamic> json) {
    return City(
      id: json['id'] is int
          ? json['id'] as int
          : int.tryParse('${json['id']}') ?? 0,
      slug: (json['slug'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      imageUrl: cityImageUrl((json['image_url'] ?? '').toString()),
      description: (json['description'] ?? '').toString(),
      historic: _splitList(json['historic']),
      restaurants: _splitList(json['restaurants']),
      cafes: _splitList(json['cafes']),
      activities: _splitList(json['events_list']),
    );
  }

  /// من كرت المدينة في صفحة الدولة بالموقع
  factory City.fromSite(Map<String, String> d) => City(
        id: 0,
        slug: d['ref'] ?? '',
        name: d['name'] ?? '',
        imageUrl: cityImageUrl(d['img'] ?? ''),
        description: d['desc'] ?? '',
        historic: _splitList(d['historic']),
        restaurants: _splitList(d['restaurants']),
        cafes: _splitList(d['cafes']),
        activities: _splitList(d['events']),
      );

  /// الاسم بالعربي (قبل الشرطة): "أوساكا – Osaka" يرجع "أوساكا"
  String get arabicName => name.split(' – ').first.trim();

  /// الاسم بالإنجليزي (بعد الشرطة)، أو فاضي لو ما فيه
  String get englishName {
    final parts = name.split(' – ');
    return parts.length > 1 ? parts.sublist(1).join(' – ').trim() : '';
  }
}

/// من صفحة الدولة في الموقع نفسها (صورها محدّثة). الباك إند احتياط، ولما ينضاف شي من لوحة التحكم.
Future<List<City>> fetchCities(String countrySlug) async {
  List<City> cities = const [];
  try {
    final card = (await SiteContent.countryCards()).where((c) => c.id == countrySlug).firstOrNull;
    if (card != null) {
      final page = await SiteContent.country('/countries/${card.region}/${card.id}');
      cities = [for (final c in page.cities) City.fromSite(c)];
    }
  } catch (_) {}
  if (cities.isEmpty) return _fetchDbCities(countrySlug);
  final added = await SiteContent.addedIds('cities');
  if (added.isEmpty) return cities;
  try {
    return [...cities, ...(await _fetchDbCities(countrySlug)).where((c) => added.contains(c.id))];
  } catch (_) {
    return cities;
  }
}

Future<List<City>> _fetchDbCities(String countrySlug) async {
  final response = await http
      .get(
        Uri.parse(
          'https://sofrh-1.onrender.com/countries/'
          '${Uri.encodeComponent(countrySlug)}/cities',
        ),
      )
      .timeout(const Duration(seconds: 45));

  if (response.statusCode != 200) {
    throw Exception('فشل تحميل المدن');
  }

  final data = jsonDecode(utf8.decode(response.bodyBytes));
  if (data is! List) throw Exception('رد غير متوقع');

  return data
    .whereType<Map>()
    .map((e) => City.fromJson(Map<String, dynamic>.from(e)))
    .where((c) => c.slug.isNotEmpty && c.imageUrl.isNotEmpty)
    .toList();
}