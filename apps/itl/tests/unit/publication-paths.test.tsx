import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { useMDXComponents } from "../../mdx-components";
import { PublicationLink } from "../../components/publication/publication-link";

afterEach(() => vi.unstubAllEnvs());

it("keeps MDX cross-references and publication links in the same application", () => {
  vi.stubEnv("NEXT_PUBLIC_PORTFOLIO_BASE", "/itl");
  const Anchor = useMDXComponents({}).a;
  if (typeof Anchor !== "function")
    throw new Error("Expected the MDX link renderer");
  const html = renderToStaticMarkup(
    <>
      <Anchor href="/twin-capsule">Twin Capsule</Anchor>
      <Anchor href="/experiment-fabric/demo?run=1#result">Demo</Anchor>
      <PublicationLink href="/ai-scientist">AI Scientist</PublicationLink>
      <Anchor href="#diagram">Diagram</Anchor>
      <Anchor href="https://aserdargun.com/">Home</Anchor>
      <Anchor href="//example.org/">External</Anchor>
    </>,
  );
  for (const url of [
    "/itl/twin-capsule",
    "/itl/experiment-fabric/demo?run=1#result",
    "/itl/ai-scientist",
    "#diagram",
    "https://aserdargun.com/",
    "//example.org/",
  ]) {
    expect(html).toContain('href="' + url + '"');
  }
});
