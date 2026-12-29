export function portfolioGraphPlugin(): {
  name: string;
  enforce: "pre";
  apply: "build";
  load(id: string): string | null;
};
