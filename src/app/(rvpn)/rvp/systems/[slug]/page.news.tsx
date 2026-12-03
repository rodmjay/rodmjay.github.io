import { SystemPage, systemMeta, systemParams } from "@/rvp/news/Pages";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = systemParams;
export const generateMetadata = async ({ params }: P) => systemMeta("en", (await params).slug);
export default async function Page({ params }: P) { return <SystemPage lang="en" slug={(await params).slug} />; }
