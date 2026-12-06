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
