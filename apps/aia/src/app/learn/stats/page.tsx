import { StatsPageView } from "@/components/learn/stats-home";

export function generateMetadata() {
  return {
    title: "Progress — Learn · AI Ecosystem Atlas",
    description:
      "How many AI/ML concepts you have reviewed, how many are due, and your quiz accuracy.",
  };
}

export default function StatsPage() {
  return <StatsPageView />;
}
