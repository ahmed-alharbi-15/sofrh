import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// «تذكرني»: يحفظ الإيميل فقط. الجلسة نفسها تبقى بالتوكن (UserSession)،
/// وكلمة المرور ما تنحفظ في الجهاز أبداً.
class RememberMe {
  static const _storage = FlutterSecureStorage();

  static Future<void> save(String email) async {
    await _storage.write(key: 'remember_email', value: email);
    // تنظيف: نسخ قديمة كانت تحفظ كلمة المرور
    await _storage.delete(key: 'remember_password');
  }

  static Future<void> clear() async {
    await _storage.delete(key: 'remember_email');
    await _storage.delete(key: 'remember_password');
  }

  static Future<String?> loadEmail() async {
    // تنظيف: نسخ قديمة كانت تحفظ كلمة المرور
    await _storage.delete(key: 'remember_password');
    return _storage.read(key: 'remember_email');
  }
}
