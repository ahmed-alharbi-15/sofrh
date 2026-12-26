import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class UserSession {
  // توكن الدخول (JWT): السيرفر ياخذ هوية المستخدم منه بس، فيُرسل مع كل طلب خاص
  static const _secure = FlutterSecureStorage();
  static const _tokenKey = 'auth_token';

  /// ينزاد لما يتم الدخول من مكان غير الشريط العلوي (مثل المساعد)، عشان الشريط يحدّث الحساب
  static final ValueNotifier<int> changes = ValueNotifier(0);

  static Future<void> saveToken(String? token) async {
    if (token == null || token.isEmpty) return;
    try {
      await _secure.write(key: _tokenKey, value: token);
    } catch (_) {}
  }

  static Future<String?> getToken() async {
    try {
      return await _secure.read(key: _tokenKey);
    } catch (_) {
      return null;
    }
  }

  /// ترويسات الطلب: Authorization: Bearer <token> (+ Content-Type لو json = true)
  static Future<Map<String, String>> authHeaders({bool json = false}) async {
    final token = await getToken();
    return {
      if (json) 'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  /// 401 = التوكن انتهى أو صار غير صالح → نطلع المستخدم عشان يسجّل دخول من جديد
  static Future<void> handleUnauthorized(int statusCode) async {
    if (statusCode == 401) await clearUser();
  }

  static Future<void> saveUser({
    required String name,
    required String email,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    final previousEmail = prefs.getString('user_email');
    if (previousEmail != null && previousEmail != email) {
      await prefs.remove('user_avatar');
      await prefs.remove('user_phone');
    }
    await prefs.setString('user_name', name);
    await prefs.setString('user_email', email);
    await prefs.setBool('is_logged_in', true);
  }

  static Future<void> saveAvatar(String url) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_avatar', url);
  }

  static Future<void> savePhone(String phone) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_phone', phone);
  }

  static Future<void> clearUser() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('user_name');
    await prefs.remove('user_email');
    await prefs.remove('user_avatar');
    await prefs.remove('user_phone');
    await prefs.setBool('is_logged_in', false);
    try {
      await _secure.delete(key: _tokenKey);
    } catch (_) {}
  }

  static Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    final loggedIn = prefs.getBool('is_logged_in') ?? false;
    if (!loggedIn) return false;
    // جلسة قديمة من قبل نظام التوكن: ما تقدر تكلم السيرفر، فلازم دخول من جديد
    final token = await getToken();
    if (token == null || token.isEmpty) {
      await clearUser();
      return false;
    }
    return true;
  }

  static Future<String?> getUserName() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('user_name');
  }

  static Future<String?> getUserEmail() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('user_email');
  }

  static Future<String?> getAvatar() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('user_avatar');
  }

  static Future<String?> getPhone() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('user_phone');
  }
}