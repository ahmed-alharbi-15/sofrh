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

/// نسخة مصغّرة من الصورة (مثل sfThumb في الموقع): كلاودنري بالمقاس المطلوب، وصور الموقع من /img/thumb/.
String sfThumb(String url, int width) {
  const site = 'https://sofrh.vercel.app/img/';
  if (width <= 600 && url.startsWith(site) && !url.startsWith('${site}thumb/')) {
    return '${site}thumb/${url.substring(site.length)}.webp';
  }
  return url.replaceFirstMapped(
    RegExp(r'^(https://res\.cloudinary\.com/[^/]+/image/upload/)(?:[a-z]+_[^/]*/)*'),
    (m) => '${m[1]}f_webp,q_auto,c_limit,w_$width/',
  );
}

/// أصل المصغرة لو ما لقيناها، أو null لو الرابط مو مصغرة.
String? sfThumbOriginal(String url) => url.contains('/img/thumb/') && url.endsWith('.webp')
    ? url.replaceFirst('/img/thumb/', '/img/').substring(0, url.length - 'thumb/'.length - '.webp'.length)
    : null;
