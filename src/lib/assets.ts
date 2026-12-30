const assetOrigin = import.meta.env["VITE_ASSET_ORIGIN"];

export function resolveAssetUrl(url: string) {
  if (assetOrigin) return new URL(url, assetOrigin).href;
  return `${import.meta.env.BASE_URL}${url.replace(/^\/+/, "")}`;
}
