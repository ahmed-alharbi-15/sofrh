import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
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

/// إشعارات سفرة (Firebase). اللي يوافق يشترك في موضوع واحد، والأدمن يرسل له من لوحة التحكم.
/// ما نحفظ أي جهاز عندنا، وما نشغّل شي قبل موافقة المستخدم.
class SfPush {
  static const _onKey = 'push_on';
  static const _askedKey = 'push_asked';
  static const _opensKey = 'push_opens';
  static const _topic = 'news';

  // أرقام تعريف مشروع Firebase (تنزل مع التطبيق، مو سرية)
  static const _options = FirebaseOptions(
    apiKey: 'AIzaSyDXFrKgQbdhKulr2z_P0T2dssex8-W4BuU',
    appId: '1:844183928099:ios:e16c47bcf52204cd7e6096',
    messagingSenderId: '844183928099',
    projectId: 'sofrah-d5387',
    iosBundleId: 'com.sofraah.app',
  );

  /// مفعّلة عند المستخدم؟
  static final ValueNotifier<bool> on = ValueNotifier(false);

  /// التبويب اللي يفتحه الإشعار لما ينضغط
  static final ValueNotifier<int?> opened = ValueNotifier(null);

  // الآيفون فقط للحين. الأندرويد يحتاج إعداد لحاله
  static bool get supported =>
      !kIsWeb &&
      defaultTargetPlatform == TargetPlatform.iOS &&
      _options.apiKey.isNotEmpty;

  static Future<void>? _starting;
  static Future<void> start() => _starting ??= _start();

  static Future<void> _start() async {
    if (!supported) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setInt(_opensKey, (prefs.getInt(_opensKey) ?? 0) + 1);
      await Firebase.initializeApp(options: _options);
      final fm = FirebaseMessaging.instance;
      FirebaseMessaging.onMessageOpenedApp.listen(_open);
      final first = await fm.getInitialMessage();
      if (first != null) _open(first);
      // يطلع الإشعار حتى لو التطبيق مفتوح
      await fm.setForegroundNotificationPresentationOptions(alert: true, sound: true);
      if (prefs.getBool(_onKey) != true) return;
      on.value = _allowed(await fm.getNotificationSettings());
      if (on.value) await _subscribe();
    } catch (_) {
      // بدون نت أو فشل Firebase: التطبيق يكمل عادي، ونعيد المحاولة لو ضغط التفعيل
      if (Firebase.apps.isEmpty) _starting = null;
    }
  }

  static void _open(RemoteMessage m) {
    final tab = int.tryParse('${m.data['tab'] ?? ''}');
    if (tab != null && tab >= 0 && tab <= 4) opened.value = tab;
  }

  static bool _allowed(NotificationSettings s) =>
      s.authorizationStatus == AuthorizationStatus.authorized ||
      s.authorizationStatus == AuthorizationStatus.provisional;

  static Future<void> _subscribe() async {
    final fm = FirebaseMessaging.instance;
    await fm.setAutoInitEnabled(true);
    // Apple تعطي الجهاز رمزه بعد ثواني من الموافقة، والاشتراك يفشل قبله
    for (var i = 0; i < 20 && await fm.getAPNSToken() == null; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 500));
    }
    await fm.subscribeToTopic(_topic).timeout(const Duration(seconds: 20));
  }

  /// يرجع null لو تفعّلت، أو رسالة للمستخدم
  static Future<String?> enable() async {
    try {
      await start();
      final settings = await FirebaseMessaging.instance.requestPermission();
      if (!_allowed(settings)) {
        return 'الإشعارات مقفلة من إعدادات الآيفون. افتح الإعدادات، ثم سفرة، ثم الإشعارات.';
      }
      await _subscribe();
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_onKey, true);
      on.value = true;
      return null;
    } catch (_) {
      return 'تعذر تفعيل الإشعارات، تأكد من النت وحاول مرة ثانية';
    }
  }

  static Future<String?> disable() async {
    try {
      await start();
      final fm = FirebaseMessaging.instance;
      await fm.unsubscribeFromTopic(_topic).timeout(const Duration(seconds: 20));
      await fm.setAutoInitEnabled(false);
      // unregister البديلة تحتاج نظام FID غير مفعّل عندنا
      // ignore: deprecated_member_use
      await fm.deleteToken();
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_onKey, false);
      on.value = false;
      return null;
    } catch (_) {
      return 'تعذر إيقاف الإشعارات، تأكد من النت وحاول مرة ثانية';
    }
  }

  /// نسأل مرة وحدة بس، ومن ثاني فتحة للتطبيق
  static Future<bool> shouldAsk() async {
    if (!supported) return false;
    await start();
    final prefs = await SharedPreferences.getInstance();
    return !on.value &&
        prefs.getBool(_askedKey) != true &&
        (prefs.getInt(_opensKey) ?? 0) >= 2;
  }

  static Future<void> markAsked() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_askedKey, true);
  }
}
