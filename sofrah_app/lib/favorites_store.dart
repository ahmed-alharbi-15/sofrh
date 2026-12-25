import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'favorites_service.dart';
import 'user_session.dart';

/// مخزن مشترك لحالة المفضلة (ChangeNotifier بدون مكتبات خارجية).
/// استخدم AnimatedBuilder(animation: FavoritesStore.instance, ...) لإعادة البناء تلقائياً.
class FavoritesStore extends ChangeNotifier {
  FavoritesStore._();
  static final instance = FavoritesStore._();

  // type → مجموعة المعرّفات المحفوظة
  final Map<String, Set<String>> _favIds = {};
  bool _isLoaded = false;

  bool get isLoaded => _isLoaded;

  bool isFavorite(String type, String id) {
    if (id.isEmpty) return false;
    return _favIds[type]?.contains(id) ?? false;
  }

  /// يحمّل المفضلة من الباك إند ويُحدّث الحالة.
  Future<void> load(String email) async {
    if (email.isEmpty) return;
    final result = await FavoritesService.fetch(email);
    if (result == null) return;
    _applyMap(result);
    _isLoaded = true;
    notifyListeners();
  }

  /// يزامن الحالة من نتيجة fetch موجودة (بدون طلب إضافي).
  void syncFromItems(Map<String, List<FavoriteItem>> items) {
    _applyMap(items);
    _isLoaded = true;
    notifyListeners();
  }

  void _applyMap(Map<String, List<FavoriteItem>> items) {
    _favIds.clear();
    items.forEach((type, list) {
      _favIds[type] = list.map((e) => e.id).toSet();
    });
  }

  /// يمسح الحالة عند تسجيل الخروج.
  void clear() {
    _favIds.clear();
    _isLoaded = false;
    notifyListeners();
  }

  /// تبديل المفضلة مع تحديث متفائل.
  /// يرجع رسالة الخطأ أو null لو نجح.
  Future<String?> toggle({
    required String type,
    required String id,
    required String name,
    required String img,
    required String email,
  }) async {
    if (id.isEmpty) return 'تعذر حفظ هذا العنصر'; // slug غير متاح بعد
    if (email.isEmpty) return 'سجّل دخولك أول عشان تحفظ';

    final set = _favIds.putIfAbsent(type, () => {});
    final wasFavorite = set.contains(id);

    // تحديث متفائل فوري
    if (wasFavorite) {
      set.remove(id);
    } else {
      set.add(id);
    }
    notifyListeners();

    // طلب الباك إند
    bool ok;
    if (wasFavorite) {
      ok = await FavoritesService.remove(email: email, type: type, id: id);
    } else {
      ok = await FavoritesService.add(
          email: email, type: type, id: id, name: name, img: img);
    }

    if (!ok) {
      // تراجع لو فشل الطلب
      if (wasFavorite) {
        set.add(id);
      } else {
        set.remove(id);
      }
      notifyListeners();
      return wasFavorite ? 'تعذر إزالة المفضلة' : 'تعذر إضافة المفضلة';
    }
    return null;
  }
}

/// علامة الحفظ لكرت أكلة أو فعالية أو مدينة. [id] هو معرّف الموقع، وممكن يتأخر لين نلقاه.
class FavoriteBookmark extends StatefulWidget {
  final String type;
  final Future<String?> id;
  final String name;
  final String img;

  const FavoriteBookmark({super.key, required this.type, required this.id, required this.name, required this.img});

  @override
  State<FavoriteBookmark> createState() => _FavoriteBookmarkState();
}

class _FavoriteBookmarkState extends State<FavoriteBookmark> {
  bool _busy = false;

  static const _savedText = {
    'recipe': 'انحفظت الأكلة في ملفك الشخصي',
    'event': 'انحفظت الفعالية في ملفك الشخصي',
    'city': 'انحفظت المدينة في ملفك الشخصي',
  };

  Future<void> _toggle(String id) async {
    if (_busy) return;
    if (!await UserSession.isLoggedIn()) {
      if (mounted) SfToast.show(context, 'سجّل دخولك عشان تقدر تحفظ', type: SfToastType.error);
      return;
    }
    _busy = true;
    final store = FavoritesStore.instance;
    final email = await UserSession.getUserEmail() ?? '';
    final wasSaved = store.isFavorite(widget.type, id);
    final err = await store.toggle(
      type: widget.type,
      id: id,
      name: widget.name.split(RegExp(r'\s+[–-]\s+')).first.trim(),
      img: widget.img,
      email: email,
    );
    _busy = false;
    if (!mounted) return;
    if (err != null) {
      SfToast.show(context, err, type: SfToastType.error);
    } else if (wasSaved) {
      SfToast.show(context, 'انشالت من المحفوظات');
    } else {
      SfToast.show(context, _savedText[widget.type] ?? 'انحفظت في ملفك الشخصي', type: SfToastType.success);
    }
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<String?>(
      future: widget.id,
      builder: (context, snap) {
        final id = snap.data ?? '';
        if (id.isEmpty) return const SizedBox(width: 44, height: 44);
        return AnimatedBuilder(
          animation: FavoritesStore.instance,
          builder: (_, _) => SfBookmark(
            saved: FavoritesStore.instance.isFavorite(widget.type, id),
            onTap: () => _toggle(id),
          ),
        );
      },
    );
  }
}
