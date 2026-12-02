export function previewUrl(url) {
  return url.startsWith('/samples/') ? `${import.meta.env.BASE_URL}${url.slice(1)}` : url;
}
