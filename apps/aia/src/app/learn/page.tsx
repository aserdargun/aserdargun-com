import { LearnPageView } from "@/components/learn/learn-home";

export function generateMetadata() {
  return {
    alternates: { canonical: "/learn" },
    title: "AI/ML Concept Learner — AI Ecosystem Atlas",
    description:
      "Explore AI/ML concepts with primary references, explanatory diagrams, quizzes, and local spaced-repetition reviews.",
  };
}

export default function LearnPage() {
  return <LearnPageView />;
}
