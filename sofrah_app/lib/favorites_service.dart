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
      // [DEBUG TEMP] — مؤقت لتشخيص المشاكل
      debugPrint('[FavService] ADD ▶ status=\${response.statusCode} body=\${response.body}');
      await UserSession.handleUnauthorized(response.statusCode);
      return response.statusCode >= 200 && response.statusCode < 300;
    } catch (e) {
      debugPrint('[FavService] ADD ✗ error=\$e');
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
      // [DEBUG TEMP] — مؤقت لتشخيص المشاكل
      debugPrint('[FavService] REMOVE ▶ status=\${response.statusCode} body=\${response.body}');
      await UserSession.handleUnauthorized(response.statusCode);
      return response.statusCode >= 200 && response.statusCode < 300;
    } catch (e) {
      debugPrint('[FavService] REMOVE ✗ error=\$e');
      return false;
    }
  }
}