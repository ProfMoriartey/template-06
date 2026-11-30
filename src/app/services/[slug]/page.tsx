import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/content/site";
import { Department } from "@/components/department/Department";
import { ClosingCta } from "@/components/cta/ClosingCta";

const findService = (slug: string) => site.services.list.find((s) => s.key === slug);

/** One static page per department, built at deploy time. */
export function generateStaticParams() {
  return site.services.list.map((s) => ({ slug: s.key }));
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const service = findService((await params).slug);
  if (!service) return {};
  return { title: `${service.name} · ${site.name}`, description: service.summary };
}

export default async function DepartmentPage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  if (!findService(slug)) notFound();
  return (
    <main id="main" tabIndex={-1}>
      <Department slug={slug} />
      <ClosingCta />
    </main>
  );
}
