// Next Link applies basePath. Forms, plain anchors and history calls need it explicitly.
export function publicPath(path: string): string {
  const base = process.env.NEXT_PUBLIC_PORTFOLIO_BASE || "";
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith(base + "/")
    ? base + path : path;
}
