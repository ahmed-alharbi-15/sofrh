import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'image_url.dart';
import 'user_session.dart';

class FavoriteItem {
  final String id;
  final String name;
  final String img;

  const FavoriteItem({
    required this.id,
    required this.name,
    required this.img,
  });

  factory FavoriteItem.fromJson(Map<String, dynamic> json) {
    return FavoriteItem(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      img: (json['img'] ?? '').toString(),
    );
  }

  /// يحوّل مسار الصورة النسبي أو الكامل إلى رابط صالح لـ CachedNetworkImage.
  String get imageUrl => resolveImageUrl(img);
}

class FavoritesService {
  static const String _base = 'https://sofrh-1.onrender.com';

  /// يرجّع المفضلة مجمّعة حسب النوع، أو null لو تعذر الاتصال.
  static Future<Map<String, List<FavoriteItem>>?> fetch(String email) async {
    try {
      final response = await http
          .get(Uri.parse('$_base/favorites'), headers: await UserSession.authHeaders())
          .timeout(const Duration(seconds: 45));
      await UserSession.handleUnauthorized(response.statusCode);
      if (response.statusCode != 200) return null;

      final data = jsonDecode(utf8.decode(response.bodyBytes));
      final favorites = data is Map ? data['favorites'] : null;
      final result = <String, List<FavoriteItem>>{};

      if (favorites is Map) {
        favorites.forEach((key, value) {
          if (value is List) {
            result[key.toString()] = value
                .whereType<Map>()
                .map((e) => FavoriteItem.fromJson(Map<String, dynamic>.from(e)))
                .toList();
          }
        });
      }
      return result;
    } catch (_) {
      return null;
    }
  }

  static Future<bool> add({
    required String email,
    required String type,
    required String id,
    required String name,
    required String img,
  }) async {
    try {
      final response = await http
          .post(
            Uri.parse('$_base/favorites/add'),
            headers: await UserSession.authHeaders(json: true),
            body: jsonEncode({
              'email': email,
              'type': type,
              'id': id,
              'name': name,
              'img': img,
            }),
          )
          .timeout(const Duration(seconds: 30));
      await UserSession.handleUnauthorized(response.statusCode);
      return response.statusCode >= 200 && response.statusCode < 300;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> remove({
    required String email,
    required String type,
    required String id,
  }) async {
    try {
      final response = await http
          .delete(
            Uri.parse('$_base/favorites/remove'),
            headers: await UserSession.authHeaders(json: true),
            body: jsonEncode({'email': email, 'type': type, 'id': id}),
          )
          .timeout(const Duration(seconds: 30));
      await UserSession.handleUnauthorized(response.statusCode);
      return response.statusCode >= 200 && response.statusCode < 300;
    } catch (_) {
      return false;
    }
  }
}

// ───────── بطاقات الموقع ─────────
// المفضلة وخطط الذكاء الاصطناعي تستخدم معرّفات صفحات الموقع (مثل tajine و CamelTrek و japan_tokyo)،
// فنقرأ البطاقات من نفس الصفحات عشان اللي ينحفظ هنا يطلع بالموقع والعكس.

String _unescape(String t) => t
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');

Map<String, String> _dataAttrs(String html) => {
      for (final m in RegExp(r'data-([a-z-]+)="([^"]*)"').allMatches(html)) m[1]!: _unescape(m[2]!).trim(),
    };

/// كل بطاقات صفحة الوصفات/الفعاليات: المعرّف → بياناتها
Map<String, Map<String, String>> _parseCards(String html) {
  final out = <String, Map<String, String>>{};
  final parts = html.split(RegExp(r'<div class="(?:foods|event)-card'));
  for (final part in parts.skip(1)) {
    final id = RegExp(r'\bid="([^"]+)"').firstMatch(part)?[1];
    final data = _dataAttrs(part);
    if (id != null && (data['title'] ?? '').isNotEmpty) out[id] = data;
  }
  return out;
}

String _decodeRef(String ref) {
  try {
    return Uri.decodeComponent(ref);
  } catch (_) {
    return ref; // معرّف فيه % عادية مو ترميز
  }
}

class SiteCountryPage {
  /// ref, name, img, desc, historic, restaurants, cafes, events
  final List<Map<String, String>> cities;

  /// ref, name
  final List<Map<String, String>> recipes;
  final List<Map<String, String>> events;

  const SiteCountryPage({this.cities = const [], this.recipes = const [], this.events = const []});

  factory SiteCountryPage.parse(String html) {
    List<Map<String, String>> items(String cls, String key) {
      final out = <Map<String, String>>[];
      for (final part in html.split('<div class="$cls"').skip(1)) {
        final ref = RegExp('\\?$key=([^"\'&]+)').firstMatch(part)?[1];
        final name = RegExp('class="name-$cls"[^>]*>([^<]+)<').firstMatch(part)?[1];
        if (ref != null && name != null) {
          out.add({'ref': _decodeRef(ref), 'name': _unescape(name).trim()});
        }
      }
      return out;
    }

    final cities = <Map<String, String>>[];
    for (final part in html.split('<div class="cite"').skip(1)) {
      final d = _dataAttrs(part);
      if ((d['name'] ?? '').isEmpty) continue;
      cities.add({
        'ref': RegExp(r"saveItem\('city',\s*'([^']+)'").firstMatch(part)?[1] ?? '',
        for (final k in const ['name', 'img', 'desc', 'historic', 'restaurants', 'cafes', 'events']) k: d[k] ?? '',
      });
    }
    return SiteCountryPage(cities: cities, recipes: items('foods', 'recipe'), events: items('event', 'event'));
  }
}

class SiteContent {
  static const _site = 'https://sofrh.vercel.app';
  static final Map<String, Future<Map<String, Map<String, String>>>> _cards = {};
  static final Map<String, Future<SiteCountryPage>> _countries = {};

  static Future<String> _get(String path) async {
    final res = await http.get(Uri.parse('$_site$path')).timeout(const Duration(seconds: 40));
    if (res.statusCode != 200) throw Exception('$path ${res.statusCode}');
    return utf8.decode(res.bodyBytes);
  }

  /// type: recipe أو event
  static Future<Map<String, Map<String, String>>> cards(String type) =>
      _cards[type] ??= _get(type == 'recipe' ? '/recipes' : '/events')
          .then((html) => compute(_parseCards, html))
          .catchError((Object e) {
        _cards.remove(type);
        throw e;
      });

  static Future<SiteCountryPage> country(String path) =>
      _countries[path] ??= _get(path).then(SiteCountryPage.parse).catchError((Object e) {
        _countries.remove(path);
        throw e;
      });

  static String plainCountry(String t) => t
      .replaceAll(RegExp(r'[^\u0600-\u06FF\s]'), '')
      .replaceAll(RegExp(r'[أإآا]'), 'ا')
      .replaceAll(RegExp(r'[ةه]'), 'ه')
      .replaceAll(RegExp(r'[يىئ]'), 'ي')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();

  /// معرّف الموقع لوصفة/فعالية جايه من الباك إند. فيه أسماء مكررة بين الدول (مثل ماندازي)، فنطابق الدولة بعد.
  static Future<String?> refFor(String type, String title, String country) async {
    String norm(String t) => t.replaceAll(RegExp(r'\s+'), ' ').trim();
    try {
      final all = await cards(type);
      final same = all.entries.where((e) => norm(e.value['title']!) == norm(title)).toList();
      if (same.length <= 1) return same.isEmpty ? null : same.first.key;
      for (final e in same) {
        if (plainCountry(e.value['country'] ?? '') == plainCountry(country)) return e.key;
      }
      return null;
    } catch (_) {
      return null;
    }
  }
}
