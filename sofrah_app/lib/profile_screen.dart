import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'user_session.dart';
import 'avatar_service.dart';
import 'account_avatar.dart';
import 'favorites_service.dart';
import 'favorites_store.dart';
import 'settings_screen.dart';
import 'countries_screen.dart' show cachedCountries;
import 'country_details_screen.dart';
import 'trip_planner_screen.dart' show AiPlanScreen, openSiteCard;
import 'image_url.dart';

class _FavTab {
  final String label;
  final String type;
  final String icon; // اسم أيقونة سفرة (SfIcon)
  final String emptyText;
  final bool ai; // خطط الذكاء الاصطناعي (ai-<رقم>) لها تبويبها الخاص

  const _FavTab(this.label, this.type, this.icon, this.emptyText, {this.ai = false});

  static final aiId = RegExp(r'^ai-(\d+)$');

  bool shows(FavoriteItem item) => type != 'plan' || aiId.hasMatch(item.id) == ai;
}

const List<_FavTab> _favTabs = [
  _FavTab('خططي', 'plan', 'plans', 'ما عندك خطط محفوظة'),
  _FavTab('خطتي Ai', 'plan', 'aiplans', 'ما حفظت خطة من الذكاء الاصطناعي بعد، جرّبها من صفحة خطتي', ai: true),
  _FavTab('الدول', 'country', 'countries', 'ما عندك دول محفوظة'),
  _FavTab('المدن', 'city', 'cities', 'ما عندك مدن محفوظة'),
  _FavTab('الفعاليات', 'event', 'events', 'ما عندك فعاليات محفوظة'),
  _FavTab('الوصفات', 'recipe', 'recipes', 'ما عندك وصفات محفوظة'),
];

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late TabController _tabController;
  String _userName = '';
  String _userEmail = '';
  String _avatarUrl = '';

  Map<String, List<FavoriteItem>> _favorites = {};
  bool _loadingFavorites = true;
  bool _favoritesFailed = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _tabController = TabController(length: _favTabs.length, vsync: this);
    _loadUser();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _tabController.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _loadFavorites(showSpinner: false);
    }
  }

  void _showMessage(String message, {SfToastType type = SfToastType.error}) =>
      SfToast.show(context, message, type: type);

  Future<void> _loadUser() async {
    final name = await UserSession.getUserName() ?? '';
    final email = await UserSession.getUserEmail() ?? '';
    final cachedAvatar = await UserSession.getAvatar() ?? '';
    if (!mounted) return;
    setState(() {
      _userName = name;
      _userEmail = email;
      _avatarUrl = cachedAvatar;
    });

    _loadFavorites();

    if (email.isEmpty) return;
    final remoteAvatar = await AvatarService.fetchAvatar(email);
    if (remoteAvatar == null || !mounted) return;
    await UserSession.saveAvatar(remoteAvatar);
    if (!mounted) return;
    setState(() => _avatarUrl = remoteAvatar);
  }

  Future<void> _loadFavorites({
    bool showSpinner = true,
    bool notifyOnError = false,
  }) async {
    final email = _userEmail.isNotEmpty
        ? _userEmail
        : (await UserSession.getUserEmail() ?? '');

    if (email.isEmpty) {
      if (mounted) setState(() => _loadingFavorites = false);
      return;
    }

    if (showSpinner && mounted) {
      setState(() {
        _loadingFavorites = true;
        _favoritesFailed = false;
      });
    }

    final result = await FavoritesService.fetch(email);
    if (!mounted) return;

    if (result == null) {
      setState(() {
        _loadingFavorites = false;
        _favoritesFailed = true;
      });
      if (notifyOnError) _showMessage('تعذر تحديث المفضلة');
      return;
    }

    setState(() {
      _favorites = result;
      _loadingFavorites = false;
      _favoritesFailed = false;
    });
    FavoritesStore.instance.syncFromItems(result);
  }

  Future<void> _removeFavorite(String type, FavoriteItem item) async {
    final list = _favorites[type];
    if (list == null) return;
    final index = list.indexOf(item);
    if (index < 0) return;

    setState(() => list.removeAt(index));

    final ok = await FavoritesService.remove(
      email: _userEmail,
      type: type,
      id: item.id,
    );
    if (ok || !mounted) return;

    setState(() {
      list.insert(index > list.length ? list.length : index, item);
    });
    _showMessage('تعذر الحذف، حاول مرة ثانية');
  }

  Future<void> _logout() async {
    await UserSession.clearUser();
    FavoritesStore.instance.clear();
    if (mounted) {
      Navigator.pop(context);
    }
  }

  /// كل محفوظ ينفتح فوق الملف الشخصي، والرجوع يرجّعك لنفس المكان
  Future<void> _openItem(_FavTab tab, FavoriteItem item) async {
    final aiMatch = tab.ai ? _FavTab.aiId.firstMatch(item.id) : null;
    if (aiMatch != null) {
      await Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => AiPlanScreen(
            countryId: '',
            countryName: item.name.replaceFirst('✨', '').split(' – ').first.trim(),
            savedId: int.parse(aiMatch.group(1)!),
          ),
        ),
      );
    } else if (tab.type == 'country' || tab.type == 'plan') {
      // معرّف الخطة العادية = الدولة + تاريخ الحفظ
      final id = item.id.replaceFirst(RegExp(r'-\d{4}-\d{2}-\d{2}$'), '');
      final slug = id == 'morocco' ? 'moroco' : id;
      try {
        final country = (await cachedCountries()).where((c) => c.slug == slug || c.slug == id).firstOrNull;
        if (!mounted) return;
        if (country == null || !country.isActive) {
          _showMessage('هذا المحتوى غير متاح حالياً', type: SfToastType.info);
          return;
        }
        await Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => CountryDetailsScreen(country: country)),
        );
      } catch (_) {
        if (mounted) _showMessage('تعذر فتح الدولة، تأكد من الاتصال');
        return;
      }
    } else {
      await openSiteCard(context, tab.type, item.id);
    }
    if (mounted) _loadFavorites(showSpinner: false); // ممكن شال الحفظ من داخل الكرت
  }

  Widget _favoriteCard(
    _FavTab tab,
    FavoriteItem item,
    Color cardColor,
    Color textColor,
  ) {
    final placeholder = Container(
      width: 84,
      height: 84,
      alignment: Alignment.center,
      color: AppColors.primary.withValues(alpha: 0.15),
      child: SfIcon(tab.icon, size: 36),
    );

    // الخطة محفوظة كذا: الدولة – الميزانية – الأيام، ونعرضها بأيقوناتها مثل الموقع
    final parts = item.name.replaceFirst('✨', '').trim().split(' – ');
    final isPlan = tab.type == 'plan';
    Widget meta(String icon, String text) => Padding(
          padding: const EdgeInsets.only(top: 3),
          child: Row(children: [
            SfIcon(icon, size: 17, color: textColor.withValues(alpha: 0.75)),
            const SizedBox(width: 6),
            Flexible(
              child: Text(text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: textColor.withValues(alpha: 0.75), fontSize: 13)),
            ),
          ]),
        );

    return Directionality(
      textDirection: TextDirection.rtl,
      child: GestureDetector(
       behavior: HitTestBehavior.opaque,
       onTap: () => _openItem(tab, item),
       child: Container(
        decoration: BoxDecoration(
          color: cardColor,
          borderRadius: BorderRadius.circular(14),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.06),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: const BorderRadiusDirectional.horizontal(
                start: Radius.circular(14),
              ),
              child: item.imageUrl.isEmpty
                  ? placeholder
                  : CachedNetworkImage(
                      imageUrl: sfThumb(item.imageUrl, 200),
                      fadeInDuration: Duration.zero,
                      fadeOutDuration: Duration.zero,
                      width: 84,
                      height: 84,
                      fit: BoxFit.cover,
                      placeholder: (context, url) => placeholder,
                      errorWidget: (context, url, error) => placeholder,
                    ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      isPlan ? parts.first : parts.join(' – '),
                      maxLines: isPlan ? 1 : 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: textColor,
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    if (isPlan && parts.length > 1) meta('money', sfMoney(context, parts[1])),
                    if (isPlan && parts.length > 2) meta('days', parts[2]),
                  ],
                ),
              ),
            ),
            IconButton(
              tooltip: 'إزالة من المفضلة',
              onPressed: () => _removeFavorite(tab.type, item),
              icon: SfIcon('trash', size: 22, color: textColor.withValues(alpha: 0.8)),
            ),
          ],
        ),
       ),
      ),
    );
  }

  Widget _buildFavoritesTab(_FavTab tab, Color cardColor, Color textColor) {
    final items = (_favorites[tab.type] ?? []).where(tab.shows).toList();

    if (_loadingFavorites && _favorites.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    Widget message(Widget icon, String text) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 60),
          Center(child: icon),
          const SizedBox(height: 12),
          Text(
            text,
            textAlign: TextAlign.center,
            style: TextStyle(color: textColor.withValues(alpha: 0.7)),
          ),
          if (_favoritesFailed && _favorites.isEmpty)
            Center(
              child: TextButton(
                onPressed: () => _loadFavorites(),
                child: const Text('إعادة المحاولة'),
              ),
            ),
        ],
      );
    }

    Widget body;
    if (_favoritesFailed && _favorites.isEmpty) {
      body = message(Icon(Icons.cloud_off_outlined, size: 48, color: textColor.withValues(alpha: 0.4)), 'تعذر تحميل المفضلة');
    } else if (items.isEmpty) {
      body = message(SfIcon(tab.icon, size: 60, color: textColor.withValues(alpha: 0.55)), tab.emptyText);
    } else {
      body = ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        itemCount: items.length,
        separatorBuilder: (context, index) => const SizedBox(height: 12),
        itemBuilder: (context, index) =>
            _favoriteCard(tab, items[index], cardColor, textColor),
      );
    }

    return RefreshIndicator(
      color: AppColors.accent,
      onRefresh: () =>
          _loadFavorites(showSpinner: false, notifyOnError: true),
      child: body,
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bgColor = isDark ? AppColors.darkBackground : AppColors.lightBackground;
    final cardColor = isDark ? AppColors.darkCard : AppColors.lightCard;
    final textColor = isDark ? AppColors.darkText : AppColors.textOnBackground;

    return Scaffold(
      backgroundColor: bgColor,
      body: SafeArea(
        child: Column(
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
              decoration: const BoxDecoration(
                color: AppColors.imagePlaceholder,
                image: DecorationImage(
                  image: CachedNetworkImageProvider('${kSiteImg}Anse%20Source%20d%27Argent.jpg'),
                  fit: BoxFit.cover,
                  colorFilter: ColorFilter.mode(Color(0x8C280C64), BlendMode.srcOver),
                ),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          IconButton(
                            onPressed: _logout,
                            icon: const Icon(Icons.logout, color: Colors.white),
                          ),
                          IconButton(
                            onPressed: () async {
                              await Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (context) => const SettingsScreen(),
                                ),
                              );
                              if (!mounted) return;
                              _loadUser();
                            },
                            icon: const SfIcon('settings', size: 26, color: Colors.white),
                          ),
                        ],
                      ),
                      IconButton(
                        onPressed: () => Navigator.pop(context),
                        icon: const Icon(Icons.arrow_forward, color: Colors.white),
                      ),
                    ],
                  ),
                  AccountAvatar(
                    name: _userName,
                    avatarUrl: _avatarUrl,
                    radius: 40,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _userName.isEmpty ? '...' : _userName,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    _userEmail,
                    style: const TextStyle(
                      color: Colors.white70,
                      fontSize: 14,
                    ),
                  ),
                ],
              ),
            ),
            TabBar(
              controller: _tabController,
              isScrollable: true,
              labelColor: AppColors.accent,
              unselectedLabelColor: textColor,
              indicatorColor: AppColors.accent,
              dividerColor: AppPalette.of(context).line,
              tabAlignment: TabAlignment.start,
              labelStyle: AppText.sans(size: 14, weight: FontWeight.w600),
              unselectedLabelStyle: AppText.sans(size: 14, weight: FontWeight.w500),
              tabs: _favTabs.map((t) {
                final count = (_favorites[t.type] ?? []).where(t.shows).length;
                return Tab(
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    SfIcon(t.icon, size: 22, color: textColor),
                    const SizedBox(width: 7),
                    Text(count > 0 ? '${t.label} ($count)' : t.label),
                  ]),
                );
              }).toList(),
            ),
            Expanded(
              child: TabBarView(
                controller: _tabController,
                children: _favTabs
                    .map((t) => _buildFavoritesTab(t, cardColor, textColor))
                    .toList(),
              ),
            ),
          ],
        ),
      ),
    );
  }
}