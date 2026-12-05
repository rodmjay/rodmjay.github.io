import { indexMeta, newsWords } from "@/rvp/news/Layout";
import { News } from "@/rvp/news/Pages";

export const generateMetadata = () => indexMeta("en");
export default function Page() { return <News lang="en" page="systems" w={newsWords("en")} />; }
