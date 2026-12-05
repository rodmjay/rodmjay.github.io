import { NewsHome, homeMeta } from "@/rvp/news/Pages";

export const generateMetadata = () => homeMeta("en");
export default function Page() { return <NewsHome lang="en" />; }
