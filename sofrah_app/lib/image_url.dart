/// Converts a raw image path from the API into a fully resolved,
/// properly encoded URL ready for CachedNetworkImage / Image.network.
///
/// • ''          → ''
/// • 'https://…' → encoded if it has spaces or Arabic letters
/// • '/img/…'    → prepended with https://sofrh.vercel.app and
///                  Uri.encodeFull applied to handle spaces & Arabic chars.
String resolveImageUrl(String raw) {
  if (raw.isEmpty) return '';
  final trimmed = raw.trim();
  if (trimmed.startsWith('http')) {
    return trimmed.contains('%') ? trimmed : Uri.encodeFull(trimmed);
  }
  final path = raw.startsWith('/') ? raw : '/$raw';
  return Uri.encodeFull('https://sofrh.vercel.app$path');
}

/// نسخة مصغّرة من صورة كلاودنري (مثل sfThumb في الموقع). أي رابط ثاني يرجع زي ما هو.
String sfThumb(String url, int width) => url.replaceFirstMapped(
      RegExp(r'^(https://res\.cloudinary\.com/[^/]+/image/upload/)(?:[a-z]+_[^/]*/)*'),
      (m) => '${m[1]}f_webp,q_auto,c_limit,w_$width/',
    );
