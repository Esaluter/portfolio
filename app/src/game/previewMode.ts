export function isWaterPreviewMode(search = window.location.search) {
  return new URLSearchParams(search).get('preview') === 'water';
}
