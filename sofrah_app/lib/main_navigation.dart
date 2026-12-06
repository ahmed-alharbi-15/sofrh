import 'package:flutter/material.dart';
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

class _Account {
  final String name;
  final String email;
  final String avatarUrl;

  const _Account(this.name, this.email, this.avatarUrl);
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
  _Account? _account;

  static const List<String> _labels = [
    'الرئيسية',
    'الدول',
    'الفعاليات',
    'الوصفات',
    'خطتي',
  ];

  List<Widget> get _screens => [
        HomeScreen(onNavigate: _goTo),
        const CountriesScreen(),
        const EventsScreen(),
        const RecipesScreen(),
        const TripPlannerScreen(),
      ];

  void _goTo(int index) {
    setState(() {
      _currentIndex = index;
      _scrolled = false;
    });
  }

  bool _onScroll(ScrollNotification n) {
    if (n.depth != 0 || n.metrics.axis != Axis.vertical) return false;
    final scrolled = n.metrics.pixels > 40;
    if (scrolled != _scrolled) setState(() => _scrolled = scrolled);
    return false;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _loadAccount();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _loadAccount();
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
    final remoteAvatar = await AvatarService.fetchAvatar(email);
    if (remoteAvatar == null || !mounted) return;
    if (_account?.email != email) return;
    if (remoteAvatar != cachedAvatar) {
      await UserSession.saveAvatar(remoteAvatar);
      if (!mounted) return;
      setState(() => _account = _Account(name, email, remoteAvatar));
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
    final messenger = ScaffoldMessenger.of(context);
    await UserSession.clearUser();
    FavoritesStore.instance.clear();
    if (!mounted) return;
    setState(() => _account = null);
    messenger.showSnackBar(
      const SnackBar(content: Text('تم تسجيل الخروج')),
    );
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
    }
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
              for (var i = 0; i < _labels.length; i++)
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
                      child: Image.network(kLogoUrl, height: 40),
                    ),
                    const Spacer(),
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
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
      body: NotificationListener<ScrollNotification>(
        onNotification: _onScroll,
        child: _screens[_currentIndex],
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
