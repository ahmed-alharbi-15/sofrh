import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'countries_screen.dart' show Country, cachedCountries;
import 'events_screen.dart' show EventItem, fetchEvents, showEventSheet;
import 'recipes_screen.dart' show RecipeItem, RecipeCard, fetchRecipes;
import 'favorites_service.dart' show SiteContent;
import 'favorites_store.dart';
import 'image_url.dart';
import 'user_session.dart';
import 'city_details_screen.dart';

class CountryDetailsScreen extends StatefulWidget {
  final Country country;

  const CountryDetailsScreen({super.key, required this.country});

  @override
  State<CountryDetailsScreen> createState() => _CountryDetailsScreenState();
}

class _CountryDetailsScreenState extends State<CountryDetailsScreen> {
  late final Future<List<EventItem>> _eventsFuture;
  late final Future<List<RecipeItem>> _recipesFuture;

  @override
  void initState() {
    super.initState();
    final name = SiteContent.countryKey(widget.country.name);
    _eventsFuture = fetchEvents()
        .then((all) => all.where((e) => SiteContent.countryKey(e.country) == name).toList());
    _recipesFuture = fetchRecipes()
        .then((all) => all.where((r) => SiteContent.countryKey(r.country) == name).toList());
  }

  Widget _section<T>({
    required String number,
    required String title,
    required Future<List<T>> future,
    required Widget Function(List<T> items) builder,
  }) {
    return FutureBuilder<List<T>>(
      future: future,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const SfMessage('', loading: true);
        }
        if (snapshot.hasError) {
          return SfMessage('تعذر تحميل $title');
        }
        final items = snapshot.data ?? [];
        if (items.isEmpty) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.fromLTRB(18, 36, 18, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SfSectionTitle(number: number, title: title, count: '${items.length}'),
              const SizedBox(height: 20),
              builder(items),
            ],
          ),
        );
      },
    );
  }

  Future<void> _toggleFavorite(BuildContext context) async {
    final country = widget.country;
    // ① تحقق من تسجيل الدخول أولاً
    final loggedIn = await UserSession.isLoggedIn();
    if (!context.mounted) return;
    if (!loggedIn) {
      SfToast.show(context, 'سجّل دخولك أول عشان تحفظ', type: SfToastType.error);
      return;
    }
    // ② تحقق من وجود slug
    if (country.slug.isEmpty) {
      SfToast.show(context, 'تعذر حفظ هذي الدولة', type: SfToastType.error);
      return;
    }
    final email = await UserSession.getUserEmail() ?? '';
    final err = await FavoritesStore.instance.toggle(
      type: 'country',
      id: country.slug,
      name: country.name,
      img: country.imageUrl,
      email: email,
    );
    if (err != null && context.mounted) {
      SfToast.show(context, err, type: SfToastType.error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final country = widget.country;

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: ListView(
          padding: EdgeInsets.zero,
          children: [
            SfPageHero(
              image: country.imageUrl,
              thumb: sfThumb(country.imageUrl, 600),
              eyebrow: country.continent.isEmpty ? 'سفرة' : country.continent,
              title: country.name,
              subtitle: country.description,
              // زر الرجوع صار في الشريط العلوي الثابت
              underNav: !SfHeroBar.isStandalone(context),
              leading: SfHeroBar(
                trailing: AnimatedBuilder(
                  animation: FavoritesStore.instance,
                  builder: (ctx, _) => SfSaveButton(
                    saved: FavoritesStore.instance
                        .isFavorite('country', country.slug),
                    onTap: () => _toggleFavorite(ctx),
                  ),
                ),
              ),
            ),
            CitiesSection(countrySlug: country.slug, countryName: country.name),
            _section<RecipeItem>(
              number: '02 — الأكلات',
              title: 'أكلات ${country.name}',
              future: _recipesFuture,
              builder: (items) => GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: EdgeInsets.zero,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  mainAxisExtent: 222,
                ),
                itemCount: items.length,
                itemBuilder: (context, i) => RecipeCard(recipe: items[i]),
              ),
            ),
            _section<EventItem>(
              number: '03 — الفعاليات',
              title: 'فعاليات ${country.name}',
              future: _eventsFuture,
              builder: (items) => Column(
                children: [
                  for (final event in items)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: _EventPhotoCard(event: event),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 36),
          ],
        ),
      ),
    );
  }
}

class _EventPhotoCard extends StatelessWidget {
  final EventItem event;

  const _EventPhotoCard({required this.event});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: event.title,
      child: GestureDetector(
        onTap: () => showEventSheet(context, event),
        child: SizedBox(
          height: 220,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Stack(
              fit: StackFit.expand,
              children: [
                SfPhoto(url: sfThumb(event.imageUrl, 900)),
                const DecoratedBox(decoration: BoxDecoration(gradient: kPhotoShade)),
                Positioned(
                  right: 18,
                  left: 18,
                  bottom: 16,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (event.dateInfo.isNotEmpty)
                        Text(event.dateInfo, style: AppText.eyebrow(AppColors.eyebrowOnPhoto)),
                      Text(
                        event.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: AppText.sans(size: 18, weight: FontWeight.w600, color: Colors.white),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// زر «اكتشف [الدولة]» داخل الوصفة والفعالية، ويطلع بس لو صفحة الدولة مفتوحة
class SfCountryGo extends StatefulWidget {
  final String country;

  const SfCountryGo(this.country, {super.key});

  @override
  State<SfCountryGo> createState() => _SfCountryGoState();
}

class _SfCountryGoState extends State<SfCountryGo> {
  // أسماء مكتوبة بأكثر من طريقة في الموقع
  static const _alias = {
    'قرغيزستان': 'kyrgyzstan',
    'البوسنة والهرسك': 'bosnia',
    'بيلاروس': 'belarus',
    'أنتيغوا وبربودا': 'antiguabarbuda',
    'سانت فنسنت والغرينادين': 'stvincentgrenadines',
    'ميكرونيسيا': 'micronesia',
    'ملاوي': 'malawi',
    'جمهورية الكونغو الديمقراطية': 'democraticrepubliccongo',
    'ساو تومي وبرينسيبي': 'saotomeprincipe',
    'إريتريا': 'eritrea',
    'المملكة المتحدة': 'uk',
    'الولايات المتحدة': 'usa',
    'جزر البهاما': 'bahamas',
    'جمهورية أفريقيا الوسطى': 'centralafricanrepublic',
    'روما قرب الفاتيكان': 'vaticancity',
  };

  late final Future<Country?> _future = _find();

  Future<Country?> _find() async {
    final want = SiteContent.plainCountry(widget.country);
    if (want.isEmpty) return null;
    try {
      final open = (await cachedCountries()).where((c) => c.isActive).toList();
      final slug = _alias.entries.where((e) => SiteContent.plainCountry(e.key) == want).firstOrNull?.value;
      return open.where((c) => SiteContent.plainCountry(c.name) == want || c.slug == slug).firstOrNull;
    } catch (_) {
      return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return FutureBuilder<Country?>(
      future: _future,
      builder: (context, snap) {
        final c = snap.data;
        if (c == null) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.only(top: 28),
          child: OutlinedButton.icon(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => CountryDetailsScreen(country: c)),
            ),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(0, 50),
              side: BorderSide(color: pal.line, width: 1.5),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            icon: Icon(Icons.public, size: 19, color: pal.accentInk),
            label: Text('اكتشف ${c.name}', style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.brand)),
          ),
        );
      },
    );
  }
}
