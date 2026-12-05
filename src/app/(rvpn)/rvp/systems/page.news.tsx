import { SystemsIndex, indexMeta } from "@/rvp/news/Pages";

export const generateMetadata = () => indexMeta("en");
export default function Page() { return <SystemsIndex lang="en" />; }
