import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const ASSET_ORIGIN = "https://jmh.lovable.app";
const ASSET_PATH_PREFIX = "/__l5e/assets-v1/";

function getAssetUrl(metadata: unknown, filename: string) {
  if (
    typeof metadata !== "object" ||
    metadata === null ||
    !("url" in metadata) ||
    typeof metadata.url !== "string" ||
    !metadata.url.startsWith(ASSET_PATH_PREFIX)
  ) {
    throw new Error(`Invalid Lovable asset metadata: ${filename}`);
  }
  return metadata.url;
}

for (const filename of await readdir("src/assets")) {
  if (!filename.endsWith(".asset.json")) continue;

  const contents = await readFile(join("src/assets", filename), "utf8");
  const url = getAssetUrl(JSON.parse(contents), filename);
  const assetUrl = new URL(url, ASSET_ORIGIN);
  if (assetUrl.origin !== ASSET_ORIGIN || !assetUrl.pathname.startsWith(ASSET_PATH_PREFIX)) {
    throw new Error(`Invalid Lovable asset URL: ${url}`);
  }
  const response = await fetch(assetUrl);
  if (!response.ok) {
    throw new Error(`Could not download ${url}: ${response.status} ${response.statusText}`);
  }

  const destination = join(".output/public", assetUrl.pathname.slice(1));
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, new Uint8Array(await response.arrayBuffer()));
}
