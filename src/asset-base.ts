import arenaAssets from "./data/arena-assets.json";
/** Resolve from the compiled JS chunk, not the page pathname. The same build
 * can be mounted at either Apache alias, including every nested art page. */
const entryUrl = import.meta.url;
export const assetBase = new URL(import.meta.env.DEV ? "/" : "../", entryUrl)
  .href;
/** Artwork has its own content version: replacing a PNG must refresh an old
 * browser cache even when the simulation version does not change. */
export function withArenaRevision(url: string, path: string) {
  const revision = (arenaAssets as Record<string, string>)[path];
  return revision ? `${url}${url.includes("?") ? "&" : "?"}v=${revision}` : url;
}
export const arenaAssetUrl = (path: string) => withArenaRevision(`${assetBase}${path}`, path);
export const socketPath = import.meta.env.DEV
  ? "/socket.io"
  : new URL("socket.io", assetBase).pathname;
