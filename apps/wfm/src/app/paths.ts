// Native anchors do not inherit the React Router basename.
export function atlasPath(route: string): string {
  return (import.meta.env.VITE_PORTFOLIO_BASE || "").replace(/\/+$/, "") + route;
}
