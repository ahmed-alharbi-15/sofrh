import 'dart:convert';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:url_launcher/url_launcher.dart';
import 'app_colors.dart';
import 'home_screen.dart';
import 'login_screen.dart';
import 'countries_screen.dart';
import 'events_screen.dart';
import 'recipes_screen.dart';
import 'trip_planner_screen.dart';
import 'user_session.dart';
import 'avatar_service.dart';
import 'account_avatar.dart';
import 'profile_screen.dart';
import 'favorites_store.dart';
import 'favorites_service.dart' show SiteContent;
import 'image_url.dart';

/// أول ما يفتح التطبيق ننزل صور الكروت كلها بالخلفية (المصغرات)، والمحفوظ منها ما ينزل مرة ثانية.
/// نفس مقاسات الكروت بالضبط، عشان الصفحة تلاقي صورتها جاهزة.
Future<void> _preloadPhotos() async {
  await Future<void>.delayed(const Duration(seconds: 3));
  final cache = CachedNetworkImageProvider.defaultCacheManager;
  Future<void> all(Iterable<String> urls) async {
    final left = urls.where((u) => u.isNotEmpty).toSet().iterator;
    Future<void> worker() async {
      while (left.moveNext()) {
        try {
          final url = left.current;
          if (await cache.getFileFromCache(url) == null) await cache.downloadFile(url);
        } catch (_) {}
      }
    }

    await Future.wait([for (var i = 0; i < 4; i++) worker()]);
  }

  try {
    await all([for (final c in await cachedCountries()) if (c.isActive) sfThumb(c.imageUrl, 600)]);
    for (final (type, width) in const [('recipe', 480), ('event', 320)]) {
      final cards = await SiteContent.cards(type);
      await all([for (final d in cards.values) sfThumb(resolveImageUrl(d['img'] ?? ''), width)]);
    }
  } catch (_) {} // بدون نت: الصور تتحمل وقت ما تنفتح الصفحة
}

class _Account {
  final String name;
  final String email;
  final String avatarUrl;

  const _Account(this.name, this.email, this.avatarUrl);
}


const String kAppVersion = '1.0.0';

class AppConfig {
  final bool bannerEnabled;
  final String bannerTitle;
  final String bannerText;
  final String bannerImage;
  final int bannerTab;
  final List<String> featured;
  final bool maintenance;
  final String maintenanceMessage;
  final String minVersion;
  final String iosUrl;
  final String androidUrl;
  final Map<String, bool> sections;

  const AppConfig({
    this.bannerEnabled = false,
    this.bannerTitle = '',
    this.bannerText = '',
    this.bannerImage = '',
    this.bannerTab = -1,
    this.featured = const [],
    this.maintenance = false,
    this.maintenanceMessage = '',
    this.minVersion = '1.0.0',
    this.iosUrl = '',
    this.androidUrl = '',
    this.sections = const {},
  });

  factory AppConfig.fromJson(Map<String, dynamic> json) {
    Map<String, dynamic> part(String key) {
      final v = json[key];
      return v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};
    }

    final banner = part('banner');
    final maintenance = part('maintenance');
    final update = part('update');
    final sections = part('sections');
    return AppConfig(
      bannerEnabled: banner['enabled'] == true,
      bannerTitle: (banner['title'] ?? '').toString(),
      bannerText: (banner['text'] ?? '').toString(),
      bannerImage: (banner['image'] ?? '').toString(),
      bannerTab: int.tryParse('${banner['tab']}') ?? -1,
      featured: (json['featured'] is List)
          ? (json['featured'] as List).map((e) => e.toString()).toList()
          : const [],
      maintenance: maintenance['enabled'] == true,
      maintenanceMessage: (maintenance['message'] ?? '').toString(),
      minVersion: (update['min_version'] ?? '1.0.0').toString(),
      iosUrl: (update['ios_url'] ?? '').toString(),
      androidUrl: (update['android_url'] ?? '').toString(),
      sections: sections.map((k, v) => MapEntry(k, v != false)),
    );
  }

  bool sectionOn(String key) => sections[key] ?? true;

  bool get needsUpdate => _compareVersions(kAppVersion, minVersion) < 0;

  static int _compareVersions(String a, String b) {
    List<int> parts(String v) =>
        v.split('.').map((p) => int.tryParse(p.trim()) ?? 0).toList();
    final pa = parts(a);
    final pb = parts(b);
    for (var i = 0; i < 3; i++) {
      final x = i < pa.length ? pa[i] : 0;
      final y = i < pb.length ? pb[i] : 0;
      if (x != y) return x.compareTo(y);
    }
    return 0;
  }
}

Future<AppConfig?> fetchAppConfig() async {
  try {
    final response = await http
        .get(Uri.parse('https://sofrh-1.onrender.com/app-config'))
        .timeout(const Duration(seconds: 30));
    if (response.statusCode != 200) return null;
    final data = jsonDecode(utf8.decode(response.bodyBytes));
    if (data is! Map) return null;
    return AppConfig.fromJson(Map<String, dynamic>.from(data));
  } catch (_) {
    return null;
  }
}

class MainNavigation extends StatefulWidget {
  final VoidCallback onToggleTheme;

  const MainNavigation({super.key, required this.onToggleTheme});

  @override
  State<MainNavigation> createState() => _MainNavigationState();
}

class _MainNavigationState extends State<MainNavigation>
    with WidgetsBindingObserver {
  int _currentIndex = 0;
  bool _scrolled = false;

  // لكل تبويب Navigator خاص فيه، عشان الشريط العلوي والسفلي يبقون ثابتين
  // حتى لو دخلت دولة أو مدينة أو أي صفحة داخلية
  final List<GlobalKey<NavigatorState>> _navKeys =
      List.generate(5, (_) => GlobalKey<NavigatorState>());
  late final List<_TabObserver> _observers =
      List.generate(5, (_) => _TabObserver(_onTabRouteChanged));
  final ValueNotifier<AppConfig> _configVN = ValueNotifier(const AppConfig());
  bool _canPop = false;
  final Set<int> _built = {0};

  NavigatorState? get _tabNav => _navKeys[_currentIndex].currentState;

  void _onTabRouteChanged() {
    // نأجّلها لبعد الفريم لأن الـ observer ينادى وسط بناء الـ Navigator
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final can = _tabNav?.canPop() ?? false;
      if (can != _canPop || _scrolled) {
        setState(() {
          _canPop = can;
          _scrolled = false;
        });
      }
    });
  }

  void _goBack() => _tabNav?.maybePop();
  _Account? _account;
  AppConfig _config = const AppConfig();

  static const List<String> _sectionKeys = [
    'home',
    'countries',
    'events',
    'recipes',
    'plan',
  ];

  List<int> get _visibleTabs => [
        for (var i = 0; i < _sectionKeys.length; i++)
          if (i == 0 || _config.sectionOn(_sectionKeys[i])) i,
      ];

  Future<void> _loadConfig() async {
    final config = await fetchAppConfig();
    if (config == null || !mounted) return;
    _configVN.value = config;
    setState(() {
      _config = config;
      if (!_visibleTabs.contains(_currentIndex)) _currentIndex = 0;
    });
  }

  static const List<String> _labels = [
    'الرئيسية',
    'الدول',
    'الفعاليات',
    'الوصفات',
    'خطتي',
  ];

  List<Widget> get _screens => [
        ValueListenableBuilder<AppConfig>(
          valueListenable: _configVN,
          builder: (_, config, _) => HomeScreen(onNavigate: _goTo, config: config),
        ),
        const CountriesScreen(),
        const EventsScreen(),
        const RecipesScreen(),
        const TripPlannerScreen(),
      ];

  void _goTo(int index) {
    if (!_visibleTabs.contains(index)) return;
    if (index == _currentIndex) {
      // ضغطة ثانية على نفس التبويب: من صفحة داخلية ترجّعك لأول صفحة فيه، ومن أول صفحة تطلّعك فوق
      if (_tabNav?.canPop() ?? false) {
        _tabNav?.popUntil((r) => r.isFirst);
      } else {
        _scrollToTop();
      }
      return;
    }
    setState(() {
      _currentIndex = index;
      _built.add(index);
      _scrolled = false;
      _canPop = _navKeys[index].currentState?.canPop() ?? false;
    });
  }

  // القائمة الرئيسية في كل تبويب (تنحفظ أول ما تنزل فيها)
  final Map<int, ScrollableState> _lists = {};

  void _scrollToTop() {
    final list = _lists[_currentIndex];
    if (list == null || !list.mounted) return;
    final pos = list.position;
    if (pos.pixels <= 0) return;
    // لو نازل واجد نقرّب أول، عشان ما نمر على مئات الكروت ونحمّل صورها
    final near = pos.viewportDimension * 2;
    if (pos.pixels > near) pos.jumpTo(near);
    pos.animateTo(0, duration: const Duration(milliseconds: 450), curve: Curves.easeOutCubic);
  }

  Widget _tabNavigator(int i) {
    return Navigator(
      key: _navKeys[i],
      observers: [_observers[i]],
      onGenerateRoute: (settings) => MaterialPageRoute(
        settings: settings,
        builder: (_) => _screens[i],
      ),
    );
  }

  bool _onScroll(ScrollNotification n) {
    if (n.depth != 0 || n.metrics.axis != Axis.vertical) return false;
    final from = n.context;
    if (from != null && !(_tabNav?.canPop() ?? false)) {
      final list = Scrollable.maybeOf(from);
      if (list != null) _lists[_currentIndex] = list;
    }
    final scrolled = n.metrics.pixels > 40;
    if (scrolled != _scrolled) setState(() => _scrolled = scrolled);
    return false;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    UserSession.changes.addListener(_loadAccount);
    _loadAccount();
    _loadConfig();
    _preloadPhotos();
    SfPush.opened.addListener(_openFromPush);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _openFromPush();
      _askPush();
    });
  }

  // ضغط على إشعار: نسكّر أي صفحة مفتوحة ونروح للتبويب
  void _openFromPush() {
    final tab = SfPush.opened.value;
    if (tab == null || !mounted) return;
    SfPush.opened.value = null;
    Navigator.of(context).popUntil((r) => r.isFirst);
    if (tab != _currentIndex) _goTo(tab);
  }

  Future<void> _askPush() async {
    if (!await SfPush.shouldAsk()) return;
    await Future<void>.delayed(const Duration(seconds: 3));
    if (!mounted || ModalRoute.of(context)?.isCurrent != true) return;
    await SfPush.markAsked();
    if (!mounted) return;
    final overlay = Overlay.of(context, rootOverlay: true);
    final yes = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('تبي نعلمك بالجديد؟'),
          content: const Text(
            'نرسل لك إشعار إذا نزلت وجهات أو وصفات أو فعاليات أو عروض جديدة. '
            'تقدر توقفها من الإعدادات داخل التطبيق.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('مو الحين'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('فعّل الإشعارات'),
            ),
          ],
        ),
      ),
    );
    if (yes != true) return;
    final error = await SfPush.enable();
    SfToast.showOn(overlay, error ?? 'تفعّلت الإشعارات',
        type: error == null ? SfToastType.success : SfToastType.error);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    UserSession.changes.removeListener(_loadAccount);
    SfPush.opened.removeListener(_openFromPush);
    _configVN.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      clearCountriesCache();
      _loadAccount();
      _loadConfig();
    }
  }

  Future<void> _loadAccount() async {
    final loggedIn = await UserSession.isLoggedIn();
    if (!loggedIn) {
      if (mounted) setState(() => _account = null);
      return;
    }

    final name = await UserSession.getUserName() ?? '';
    final email = await UserSession.getUserEmail() ?? '';
    final cachedAvatar = await UserSession.getAvatar() ?? '';
    if (!mounted) return;
    setState(() => _account = _Account(name, email, cachedAvatar));

    if (email.isEmpty) return;
    FavoritesStore.instance.load(email); // ignore: discarded_futures
    // الاسم والصورة من السيرفر — لو تغيّروا من الموقع يتحدّثون هنا
    final remote = await AvatarService.fetchProfile(email);
    if (remote == null || !mounted) return;
    if (_account?.email != email) return;
    final newName = remote.name.isNotEmpty ? remote.name : name;
    final newAvatar = remote.avatar.isNotEmpty ? remote.avatar : cachedAvatar;
    if (newName != name) await UserSession.saveUser(name: newName, email: email);
    if (newAvatar != cachedAvatar) await UserSession.saveAvatar(newAvatar);
    if (!mounted) return;
    if (newName != name || newAvatar != cachedAvatar) {
      setState(() => _account = _Account(newName, email, newAvatar));
    }
  }

  Future<void> _openLogin() async {
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => const LoginScreen()),
    );
    if (!mounted) return;
    _loadAccount();
  }

  Future<void> _openProfile() async {
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => const ProfileScreen()),
    );
    if (!mounted) return;
    _loadAccount();
  }

  Future<void> _logout() async {
    final overlay = Overlay.of(context, rootOverlay: true);
    await UserSession.clearUser();
    FavoritesStore.instance.clear();
    if (!mounted) return;
    setState(() => _account = null);
    SfToast.showOn(overlay, 'تم تسجيل الخروج', type: SfToastType.success);
  }

  Future<void> _openAccount() async {
    final account = _account;
    if (account == null) {
      _openLogin();
      return;
    }

    final value = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppColors.foot,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetContext) {
        const cream = Color(0xFFFAF5EB);
        return Directionality(
          textDirection: TextDirection.rtl,
          child: SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AccountAvatar(
                    name: account.name,
                    avatarUrl: account.avatarUrl,
                    radius: 30,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    account.name.isEmpty ? 'حسابي' : account.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppText.sans(
                      size: 17,
                      weight: FontWeight.w600,
                      color: cream,
                    ),
                  ),
                  Text(
                    account.email,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppText.sans(
                      size: 12,
                      color: cream.withValues(alpha: 0.6),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Row(
                    children: [
                      Expanded(
                        child: _MenuButton(
                          label: 'تسجيل خروج',
                          filled: false,
                          onTap: () => Navigator.pop(sheetContext, 'logout'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _MenuButton(
                          label: 'الملف الشخصي',
                          filled: true,
                          onTap: () => Navigator.pop(sheetContext, 'profile'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: () => launchUrl(
                      Uri.parse('https://www.sofraah.com/about'),
                      mode: LaunchMode.externalApplication,
                    ),
                    child: Text(
                      'عن سفرة',
                      style: AppText.sans(
                        size: 13,
                        weight: FontWeight.w600,
                        color: cream.withValues(alpha: 0.75),
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: () => launchUrl(
                      Uri.parse('https://www.sofraah.com/privacy'),
                      mode: LaunchMode.externalApplication,
                    ),
                    child: Text(
                      'سياسة الخصوصية',
                      style: AppText.sans(
                        size: 13,
                        weight: FontWeight.w600,
                        color: cream.withValues(alpha: 0.75),
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: () => Navigator.pop(sheetContext, 'delete'),
                    child: Text(
                      'حذف الحساب',
                      style: AppText.sans(
                        size: 13,
                        weight: FontWeight.w600,
                        color: const Color(0xFFFF8A5C),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );

    if (!mounted || value == null) return;
    if (value == 'profile') {
      _openProfile();
    } else if (value == 'logout') {
      _logout();
    } else if (value == 'delete') {
      _deleteAccount();
    }
  }

  /// حذف الحساب نهائياً — بعد تأكيد بكلمة المرور
  Future<void> _deleteAccount() async {
    final account = _account;
    if (account == null || account.email.isEmpty) return;
    final overlay = Overlay.of(context, rootOverlay: true);

    final passwordCtrl = TextEditingController();
    final password = await showDialog<String>(
      context: context,
      builder: (dialogContext) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('حذف الحساب'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'متأكد تبي تحذف حسابك؟ بيتحذف حسابك ومفضلتك نهائياً وما تقدر ترجعه.',
              ),
              const SizedBox(height: 16),
              TextField(
                controller: passwordCtrl,
                obscureText: true,
                autofocus: true,
                textDirection: TextDirection.ltr,
                decoration: const InputDecoration(
                  labelText: 'اكتب كلمة المرور للتأكيد',
                  border: OutlineInputBorder(),
                ),
                onSubmitted: (v) => Navigator.pop(dialogContext, v),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, null),
              child: const Text('إلغاء'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, passwordCtrl.text),
              style: TextButton.styleFrom(foregroundColor: const Color(0xFFC2410C)),
              child: const Text('احذف حسابي'),
            ),
          ],
        ),
      ),
    );
    if (password == null || !mounted) return;
    if (password.isEmpty) {
      SfToast.showOn(overlay, 'اكتب كلمة المرور عشان نتأكد إنه أنت', type: SfToastType.error);
      return;
    }

    try {
      final res = await http
          .post(
            Uri.parse('https://sofrh-1.onrender.com/delete-account'),
            headers: await UserSession.authHeaders(json: true),
            body: jsonEncode({'password': password}),
          )
          .timeout(const Duration(seconds: 20));
      if (res.statusCode != 200) {
        String msg = 'تعذر حذف الحساب';
        try {
          final detail = jsonDecode(utf8.decode(res.bodyBytes))['detail'];
          if (detail is String && detail.isNotEmpty) msg = detail;
        } catch (_) {}
        SfToast.showOn(overlay, msg, type: SfToastType.error);
        return;
      }
    } catch (_) {
      SfToast.showOn(overlay, 'تعذر الاتصال بالسيرفر، حاول بعدين', type: SfToastType.error);
      return;
    }

    await UserSession.clearUser();
    FavoritesStore.instance.clear();
    if (!mounted) return;
    setState(() => _account = null);
    SfToast.showOn(overlay, 'تم حذف حسابك', type: SfToastType.success);
  }

  Widget _glassButton({
    required Widget child,
    required String label,
    required VoidCallback onTap,
    required bool overHero,
  }) {
    final pal = AppPalette.of(context);
    return Semantics(
      button: true,
      label: label,
      child: Material(
        color: overHero ? Colors.white.withValues(alpha: 0.18) : pal.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: BorderSide(
            color: overHero
                ? Colors.white.withValues(alpha: 0.38)
                : pal.line,
          ),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(10),
          onTap: onTap,
          child: SizedBox(width: 44, height: 44, child: Center(child: child)),
        ),
      ),
    );
  }

  Widget _accountIcon(bool overHero) {
    final account = _account;
    if (account == null) {
      return Icon(
        Icons.person_outline,
        size: 20,
        color: overHero ? Colors.white : AppPalette.of(context).brand,
      );
    }
    return AccountAvatar(
      name: account.name,
      avatarUrl: account.avatarUrl,
      radius: 15,
    );
  }

  static const List<IconData> _icons = [
    Icons.home_outlined,
    Icons.public,
    Icons.event_outlined,
    Icons.restaurant_menu,
    Icons.map_outlined,
  ];

  Widget _bottomBar() {
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
        child: Container(
          height: 64,
          padding: const EdgeInsets.symmetric(horizontal: 4),
          decoration: BoxDecoration(
            color: AppColors.brand,
            borderRadius: BorderRadius.circular(20),
            boxShadow: [
              BoxShadow(
                color: AppColors.ink.withValues(alpha: 0.35),
                blurRadius: 30,
                offset: const Offset(0, 14),
                spreadRadius: -12,
              ),
            ],
          ),
          child: Row(
            children: [
              for (final i in _visibleTabs)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: i == _currentIndex,
                    label: _labels[i],
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => _goTo(i),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            _icons[i],
                            size: 22,
                            color: i == _currentIndex
                                ? AppColors.accent
                                : Colors.white.withValues(alpha: 0.7),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            _labels[i],
                            maxLines: 1,
                            style: AppText.sans(
                              size: 11,
                              weight: i == _currentIndex
                                  ? FontWeight.w600
                                  : FontWeight.w500,
                              color: i == _currentIndex
                                  ? AppColors.accent
                                  : Colors.white.withValues(alpha: 0.7),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_config.maintenance) {
      return _BlockScreen(
        eyebrow: 'صيانة',
        title: 'سفرة تتجدّد',
        message: _config.maintenanceMessage.isEmpty
            ? 'نسوي تحديثات على سفرة، نرجع لكم قريب'
            : _config.maintenanceMessage,
        buttonLabel: 'جرّب مرة ثانية',
        onPressed: _loadConfig,
      );
    }
    if (_config.needsUpdate) {
      final url = Theme.of(context).platform == TargetPlatform.iOS
          ? _config.iosUrl
          : _config.androidUrl;
      return _BlockScreen(
        eyebrow: 'تحديث جديد',
        title: 'حدّث سفرة',
        message: 'فيه نسخة جديدة من التطبيق، حدّثها عشان تكمل.',
        buttonLabel: 'حدّث الحين',
        onPressed: url.isEmpty
            ? null
            : () => launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication),
      );
    }

    final pal = AppPalette.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final overHero = !_scrolled;

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(64),
        child: Container(
          decoration: BoxDecoration(
            color: overHero ? Colors.transparent : pal.bg.withValues(alpha: 0.96),
            border: Border(
              bottom: BorderSide(color: overHero ? Colors.transparent : pal.line),
            ),
          ),
          child: SafeArea(
            bottom: false,
            child: SizedBox(
              height: 64,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 18),
                child: Row(
                  textDirection: TextDirection.ltr,
                  children: [
                    GestureDetector(
                      onTap: () => _goTo(0),
                      // اللوقو أبيض: في الوضع النهاري (بعد ما ينزل الشريط عن الصورة) نقلب أبيضه بنفسجي
                      // وبنفسجيه أبيض، والبرتقالي يبقى زي ما هو
                      child: (!isDark && !overHero)
                          ? ColorFiltered(
                              colorFilter: const ColorFilter.matrix([
                                0.0081, -0.567, -0.4965, 0, 319.1352, //
                                -0.3449, -0.6417, -0.1082, 0, 297.1941, //
                                -0.6705, -0.4342, 0.7118, 0, 222.196, //
                                0, 0, 0, 1, 0,
                              ]),
                              child: Image(image: CachedNetworkImageProvider(kLogoUrl), height: 40),
                            )
                          : Image(image: CachedNetworkImageProvider(kLogoUrl), height: 40),
                    ),
                    const Spacer(),
                    ValueListenableBuilder<bool>(
                      valueListenable: SfCurrency.usd,
                      builder: (_, usd, _) => _glassButton(
                        label: usd ? 'الأسعار بالدولار، اضغط للريال' : 'الأسعار بالريال، اضغط للدولار',
                        onTap: SfCurrency.toggle,
                        overHero: overHero,
                        child: Text(
                          usd ? '\$' : '\u20C1',
                          style: AppText.sans(
                            size: 18,
                            weight: FontWeight.w700,
                            color: overHero ? Colors.white : pal.brand,
                            height: 1.2,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    _glassButton(
                      label: isDark ? 'الوضع النهاري' : 'الوضع الليلي',
                      onTap: widget.onToggleTheme,
                      overHero: overHero,
                      child: Icon(
                        isDark
                            ? Icons.light_mode_outlined
                            : Icons.dark_mode_outlined,
                        size: 20,
                        color: overHero ? Colors.white : pal.brand,
                      ),
                    ),
                    const SizedBox(width: 8),
                    _glassButton(
                      label: _account == null ? 'تسجيل دخول' : 'حسابي',
                      onTap: _openAccount,
                      overHero: overHero,
                      child: _accountIcon(overHero),
                    ),
                    if (_canPop) ...[
                      const SizedBox(width: 8),
                      _glassButton(
                        label: 'رجوع',
                        onTap: _goBack,
                        overHero: overHero,
                        child: Icon(
                          Icons.arrow_forward,
                          size: 20,
                          color: overHero ? Colors.white : pal.brand,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
      body: NotificationListener<ScrollNotification>(
        onNotification: _onScroll,
        child: NavigatorPopHandler(
          enabled: _canPop,
          onPopWithResult: (_) => _tabNav?.maybePop(),
          child: IndexedStack(
            index: _currentIndex,
            children: [
              for (var i = 0; i < 5; i++)
                // نبني التبويب أول ما ينفتح بس
                _visibleTabs.contains(i) && (i == _currentIndex || _built.contains(i))
                    ? _tabNavigator(i)
                    : const SizedBox.shrink(),
            ],
          ),
        ),
      ),
      bottomNavigationBar: _bottomBar(),
    );
  }
}

class _MenuButton extends StatelessWidget {
  final String label;
  final bool filled;
  final VoidCallback onTap;

  const _MenuButton({
    required this.label,
    required this.filled,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: filled ? AppColors.accent : Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: filled
            ? BorderSide.none
            : BorderSide(color: Colors.white.withValues(alpha: 0.25)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: SizedBox(
          height: 48,
          child: Center(
            child: Text(
              label,
              style: AppText.sans(
                size: 15,
                weight: filled ? FontWeight.w700 : FontWeight.w600,
                color: filled ? AppColors.ink : Colors.white,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BlockScreen extends StatelessWidget {
  final String eyebrow;
  final String title;
  final String message;
  final String buttonLabel;
  final VoidCallback? onPressed;

  const _BlockScreen({
    required this.eyebrow,
    required this.title,
    required this.message,
    required this.buttonLabel,
    this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(0.6, -1),
            radius: 1.4,
            colors: [Color(0xFF4A1FA8), Color(0xFF32127A), Color(0xFF1A0846), Color(0xFF110A22)],
            stops: [0, 0.38, 0.75, 1],
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 28),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Image(image: CachedNetworkImageProvider(kLogoUrl), height: 90),
                const SizedBox(height: 32),
                Text(eyebrow, style: AppText.eyebrow(AppColors.eyebrowOnPhoto)),
                const SizedBox(height: 10),
                Text(title, textAlign: TextAlign.center, style: AppText.h1()),
                const SizedBox(height: 12),
                Text(
                  message,
                  textAlign: TextAlign.center,
                  style: AppText.body(Colors.white.withValues(alpha: 0.85)),
                ),
                if (onPressed != null) ...[
                  const SizedBox(height: 28),
                  SfPrimaryButton(label: buttonLabel, onPressed: onPressed),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// يبلّغ الشاشة الرئيسية لما تنفتح أو تتسكّر صفحة داخل تبويب
class _TabObserver extends NavigatorObserver {
  final VoidCallback onChange;
  _TabObserver(this.onChange);

  @override
  void didPush(Route route, Route? previousRoute) => onChange();
  @override
  void didPop(Route route, Route? previousRoute) => onChange();
  @override
  void didRemove(Route route, Route? previousRoute) => onChange();
  @override
  void didReplace({Route? newRoute, Route? oldRoute}) => onChange();
}
