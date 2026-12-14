import 'dart:convert';
import 'package:http/http.dart' as http;
import 'user_session.dart';

class AvatarService {
  static const String _base = 'https://sofrh-1.onrender.com';

  /// يرجّع رابط الصورة، أو '' لو ما رفع صورة، أو null لو تعذر الاتصال.
  static Future<String?> fetchAvatar(String email) async {
    try {
      final response = await http
          .get(Uri.parse('$_base/avatar'), headers: await UserSession.authHeaders())
          .timeout(const Duration(seconds: 30));
      await UserSession.handleUnauthorized(response.statusCode);
      if (response.statusCode != 200) return null;
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (data is Map) return (data['avatar'] ?? '').toString();
      return null;
    } catch (_) {
      return null;
    }
  }

  /// يجيب الاسم والصورة من السيرفر — عشان لو تغيّروا من الموقع يتحدّثون هنا
  static Future<({String name, String avatar})?> fetchProfile(String email) async {
    try {
      final response = await http
          .get(Uri.parse('$_base/avatar'), headers: await UserSession.authHeaders())
          .timeout(const Duration(seconds: 15));
      await UserSession.handleUnauthorized(response.statusCode);
      if (response.statusCode != 200) return null;
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (data is! Map) return null;
      return (
        name: (data['name'] ?? '').toString().trim(),
        avatar: (data['avatar'] ?? '').toString().trim(),
      );
    } catch (_) {
      return null;
    }
  }

  /// يرفع الصورة ويرجّع الرابط الجديد، أو null لو فشل الرفع.
  static Future<String?> uploadAvatar({
    required String username,
    required String filePath,
  }) async {
    try {
      final uri = Uri.parse('$_base/upload-avatar');
      final request = http.MultipartRequest('POST', uri);
      request.headers.addAll(await UserSession.authHeaders());
      request.files.add(await http.MultipartFile.fromPath('file', filePath));
      final streamed = await request.send().timeout(const Duration(seconds: 60));
      final response = await http.Response.fromStream(streamed);
      await UserSession.handleUnauthorized(response.statusCode);
      if (response.statusCode != 200) return null;
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (data is Map && data['url'] != null) return data['url'].toString();
      return null;
    } catch (_) {
      return null;
    }
  }
}