import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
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

class SiteCountryCard {
  final String id, name, region, img, desc;
  const SiteCountryCard(this.id, this.name, this.region, this.img, this.desc);

  static List<SiteCountryCard> parseAll(String html) {
    final out = <SiteCountryCard>[];
    for (final part in html.split('<div class="country-card"').skip(1)) {
      final id = RegExp(r"saveItem\('country',\s*'([^']+)'").firstMatch(part)?[1];
      final name = RegExp(r'<h1[^>]*>([^<]+)<').firstMatch(part)?[1];
      if (id == null || name == null) continue;
      out.add(SiteCountryCard(
        id,
        _unescape(name).trim(),
        RegExp(r'data-region="([^"]+)"').firstMatch(part)?[1] ?? '',
        _unescape(RegExp(r'<img[^>]*\ssrc="([^"]+)"').firstMatch(part)?[1] ?? ''),
        _unescape(RegExp(r'<h2[^>]*>([^<]+)<').firstMatch(part)?[1] ?? '').trim(),
      ));
    }
    return out;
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

  // أسماء تختلف بين كروت الموقع وقائمة الدول (بعد plainCountry)
  static const _sameNames = {
    'اريتريا': 'ارتيريا',
    'الكونغو': 'جمهوريه الكونغو',
    'ساو تومي وبرينسيبي': 'ساو تومي وبرينسيب',
    'ميكرونيسيا': 'ولايات ميكرونيسيا المتحده',
    'روما قرب الفاتيكان': 'الفاتيكان',
  };

  /// اسم الدولة بشكل موحد للمقارنة، سواء جاء من الموقع أو من الباك إند
  static String countryKey(String t) {
    final k = plainCountry(t);
    return _sameNames[k] ?? k;
  }

  /// أرقام اللي ضافه الأدمن من لوحة التحكم (مو موجود في صفحات الموقع). kind: events أو recipes
  static Future<Set<int>> addedIds(String kind) async {
    try {
      final res = await http
          .get(Uri.parse('https://sofrh-1.onrender.com/added-content'))
          .timeout(const Duration(seconds: 12));
      if (res.statusCode != 200) return const {};
      final list = (jsonDecode(utf8.decode(res.bodyBytes)) as Map)[kind] as List;
      return {for (final x in list) (x as Map)['id'] as int};
    } catch (_) {
      return const {};
    }
  }

  static final _flags = RegExp(r'[\u{1F000}-\u{1FAFF}\u{FE0F}]', unicode: true);
  static String countryLabel(String t) => t.replaceAll(_flags, '').trim();

  static Future<List<SiteCountryCard>>? _countryCards;

  /// كروت صفحة الدول: الاسم والصورة والوصف زي الموقع بالضبط
  static Future<List<SiteCountryCard>> countryCards() =>
      _countryCards ??= _get('/countries').then(SiteCountryCard.parseAll).catchError((Object e) {
        _countryCards = null;
        throw e;
      });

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

// ───────── فهرس المدن للبحث (مثل sfCities في الموقع) ─────────
// ينقرأ من صفحات الدول المفتوحة، فأي مدينة تنضاف بالموقع تطلع بالبحث لحالها. ينحفظ بالجهاز 12 ساعة.

/// كلمات النص بعد توحيد الكتابة: همزات وتاء مربوطة وتشكيل، وبدون «ال»
List<String> searchWords(String text) => text
    .toLowerCase()
    .replaceAll(RegExp(r'[\u064B-\u065F\u0640]'), '')
    .replaceAll(RegExp(r'[أإآٱ]'), 'ا')
    .replaceAll('ة', 'ه')
    .replaceAll(RegExp(r'[ىئ]'), 'ي')
    .replaceAll('ؤ', 'و')
    .replaceAll(RegExp(r'[^a-z0-9\u0600-\u06FF]+'), ' ')
    .trim()
    .split(' ')
    .where((w) => w.isNotEmpty)
    .map((w) => w.length > 4 && w.startsWith('ال') ? w.substring(2) : w)
    .toList();

class SiteCity {
  final String ref;
  final String fullName; // «طوكيو – Tokyo»
  final String img;
  final String countryId;
  final String path;
  final String country;
  late final List<String> words = searchWords(fullName);

  SiteCity(this.ref, this.fullName, this.img, this.countryId, this.path, this.country);

  String get name => fullName.split(RegExp(r'\s+[–-]\s+')).first.trim();
}

class SiteCities {
  static const _key = 'site_cities_v1';
  static List<SiteCity> all = const [];
  static Future<void>? _job;

  /// countries: الدول المفتوحة بس. onMore تشتغل كل ما وصلت دفعة مدن.
  static Future<void> load(
    List<({String id, String path, String name})> countries, {
    void Function()? onMore,
  }) =>
      _job ??= _load(countries, onMore);

  static Future<void> _load(
    List<({String id, String path, String name})> countries,
    void Function()? onMore,
  ) async {
    final sig = (countries.map((c) => c.id).toList()..sort()).join(',');
    SharedPreferences? prefs;
    try {
      prefs = await SharedPreferences.getInstance();
      final old = jsonDecode(prefs.getString(_key) ?? 'null');
      final now = DateTime.now().millisecondsSinceEpoch;
      if (old is Map && old['sig'] == sig && now - (old['at'] as int) < const Duration(hours: 12).inMilliseconds) {
        all = [
          for (final r in old['rows'] as List)
            SiteCity('${r[0]}', '${r[1]}', '${r[2]}', '${r[3]}', '${r[4]}', '${r[5]}'),
        ];
        return;
      }
    } catch (_) {}

    final queue = [...countries];
    final rows = <SiteCity>[];
    var failed = 0, done = 0;
    Future<void> worker() async {
      while (queue.isNotEmpty) {
        final c = queue.removeAt(0);
        try {
          final page = await SiteContent.country(c.path);
          for (final x in page.cities) {
            if ((x['ref'] ?? '').isEmpty) continue;
            rows.add(SiteCity(x['ref']!, x['name']!, x['img'] ?? '', c.id, c.path, c.name));
          }
        } catch (_) {
          failed++;
        }
        if (++done % 12 == 0) {
          all = [...rows];
          onMore?.call();
        }
      }
    }

    await Future.wait([for (var i = 0; i < 6; i++) worker()]);
    all = rows;
    if (failed > 0) {
      _job = null; // ناقص؟ نجرب مرة ثانية مع البحث الجاي
      return;
    }
    try {
      await prefs?.setString(
        _key,
        jsonEncode({
          'sig': sig,
          'at': DateTime.now().millisecondsSinceEpoch,
          'rows': [for (final c in rows) [c.ref, c.fullName, c.img, c.countryId, c.path, c.country]],
        }),
      );
    } catch (_) {}
  }

  /// كل كلمة مكتوبة لازم تكون بداية كلمة باسم المدينة (أو داخلها لو 3 حروف وأكثر)
  static List<SiteCity> find(String text) {
    final q = searchWords(text);
    if (q.isEmpty || q.join().length < 2) return const [];
    int rank(SiteCity c) {
      if (q.every((w) => c.words.any((x) => x.startsWith(w)))) return c.words.first.startsWith(q.first) ? 0 : 1;
      return q.every((w) => w.length > 2 && c.words.any((x) => x.contains(w))) ? 2 : -1;
    }

    final hits = [for (final c in all) (rank(c), c)].where((e) => e.$1 >= 0).toList()
      ..sort((a, b) => a.$1.compareTo(b.$1));
    return [for (final e in hits) e.$2];
  }
}
