import { homeMeta, newsWords } from "@/rvp/news/Layout";
import { News } from "@/rvp/news/Pages";

export const generateMetadata = () => homeMeta("en");
export default function Page() { return <News lang="en" page="home" w={newsWords("en")} />; }
