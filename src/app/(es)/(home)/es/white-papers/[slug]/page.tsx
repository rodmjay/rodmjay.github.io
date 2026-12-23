import { PaperPage, paperMeta, paperSlugs } from "@/zones/papers/Papers";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => paperSlugs().map((slug) => ({ slug }));
export const generateMetadata = async ({ params }: P) => paperMeta("es", (await params).slug);
export default async function Page({ params }: P) { return <PaperPage lang="es" slug={(await params).slug} />; }
