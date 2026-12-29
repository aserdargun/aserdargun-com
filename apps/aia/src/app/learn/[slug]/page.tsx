import { notFound } from "next/navigation";
import { learnDataset } from "@/data/learn";
import { getConceptById } from "@/lib/learn/selectors";
import { ConceptView } from "@/components/learn/concept-view";

export function generateStaticParams() {
  return learnDataset.concepts.map((c) => ({ slug: c.id }));
}

interface ConceptPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ConceptPageProps) {
  const { slug } = await params;
  const concept = getConceptById(learnDataset, slug);
  if (!concept) return { title: "Concept not found — Learn" };
  return {
    title: `${concept.title} — Learn · AI Ecosystem Atlas`,
    alternates: { canonical: `/learn/${concept.id}` },
    description: concept.summary,
  };
}

export default async function ConceptPage({ params }: ConceptPageProps) {
  const { slug } = await params;
  const concept = getConceptById(learnDataset, slug);
  if (!concept) {
    notFound();
  }
  return <ConceptView slug={slug} />;
}
