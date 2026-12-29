// The portal serves JEPA Lab from a pinned snapshot. A successful CI run in
// the standalone source repository alone gives no evidence of publication.
import { createHash } from "node:crypto";

export async function readJpaRelease(request = fetch) {
  const address = "https://aserdargun.com/jpa/";
  const get = async (path) => {
    const result = await request(address + path, {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000),
    });
    if (result.status !== 200) throw new Error(`JPA ${path} responded ${result.status}`);
    return result;
  };
  const [response, page] = await Promise.all([get("release.json"), get("")]);
  const marker = await response.json();
  const digest = createHash("sha256").update(Buffer.from(await page.arrayBuffer())).digest("hex");
  if (marker.application !== "JPA" || marker.repository !== "aserdargun/jpa-aserdargun-com"
      || !/^[a-f0-9]{40}$/.test(marker.commit) || digest !== marker.files?.["index.html"]?.sha256) {
    throw new Error("JPA live index and release manifest do not match");
  }
  return { sha: marker.commit, url: address + "release.json" };
}
