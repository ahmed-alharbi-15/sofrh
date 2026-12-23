import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'countries_screen.dart' show Country;
import 'events_screen.dart' show EventItem, fetchEvents, showEventSheet;
import 'recipes_screen.dart' show RecipeItem, RecipeCard, fetchRecipes;
import 'favorites_store.dart';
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
    final name = widget.country.name.trim();
    _eventsFuture = fetchEvents()
        .then((all) => all.where((e) => e.country.trim() == name).toList());
    _recipesFuture = fetchRecipes()
        .then((all) => all.where((r) => r.country.trim() == name).toList());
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
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('سجّل دخولك أول عشان تحفظ')),
      );
      return;
    }
    // ② تحقق من وجود slug
    if (country.slug.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تعذر حفظ هذي الدولة')),
      );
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
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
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
              eyebrow: country.continent.isEmpty ? 'سفرة' : country.continent,
              title: country.name,
              subtitle: country.description,
              // زر الرجوع صار في الشريط العلوي الثابت
              leading: Row(
                children: [
                  const Spacer(),
                  AnimatedBuilder(
                    animation: FavoritesStore.instance,
                    builder: (ctx, _) => SfSaveButton(
                      saved: FavoritesStore.instance
                          .isFavorite('country', country.slug),
                      onTap: () => _toggleFavorite(ctx),
                    ),
                  ),
                ],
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
                SfPhoto(url: event.imageUrl),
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
