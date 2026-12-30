const assetOrigin = import.meta.env["VITE_ASSET_ORIGIN"];

export function resolveAssetUrl(url: string) {
  return assetOrigin ? new URL(url, assetOrigin).href : url;
}
