import { ReviewPageView } from "@/components/learn/review-home";

export function generateMetadata() {
  return {
    title: "Review — Learn · AI Ecosystem Atlas",
    description:
      "Today\u2019s spaced-repetition queue for AI/ML concepts. SM-2 picks what is due, you grade yourself.",
  };
}

export default function ReviewPage() {
  return <ReviewPageView />;
}
