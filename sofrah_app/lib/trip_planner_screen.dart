import 'package:flutter/material.dart';
import 'app_colors.dart';

class TripPlannerScreen extends StatelessWidget {
  const TripPlannerScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    const steps = [
      ['01', 'الميزانية', 'كم ميزانيتك للفرد، بدون التذاكر'],
      ['02', 'نوع الرحلة', 'عائلية، شهر عسل، مغامرة…'],
      ['03', 'المسافرين والمدة', 'كم شخص، وكم ليلة'],
      ['04', 'الفندق', 'كم نجمة تبغاه'],
      ['05', 'الوجهة', 'قارة معينة، أو خلها مفاجأة'],
    ];

    return Scaffold(
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          const SfPageHero(
            image: '${kSiteImg}%D9%84%D9%88%D8%B3%D9%8A%D8%B1%D9%86%20%28Lucerne%29.jpg',
            eyebrow: 'خطتي / 5 خطوات',
            title: 'تذكرة سفرك تبدأ هنا',
            subtitle: 'جاوب على بضع أسئلة، ونجهّز لك بطاقة صعود لأفضل الوجهات اللي تناسبك.',
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 0, 18, 36),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: pal.tint,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    'خطتي قريباً في التطبيق. هذي الخطوات اللي بتمر عليها:',
                    style: AppText.sans(size: 14, weight: FontWeight.w600, color: pal.brand),
                  ),
                ),
                const SizedBox(height: 16),
                for (final step in steps)
                  Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: pal.surface,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: pal.line),
                    ),
                    child: Row(
                      children: [
                        Text(step[0], style: AppText.mono(size: 28, weight: FontWeight.w700, color: AppColors.accent, height: 1)),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(step[1], style: AppText.h3(pal.brand)),
                              Text(step[2], style: AppText.small(pal.ink3)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
