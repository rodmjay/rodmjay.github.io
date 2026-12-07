import { newsWords, storyMeta } from "@/rvp/news/Layout";
import { News } from "@/rvp/news/Pages";

export const generateMetadata = () => storyMeta("en");
export default function Page() { return <News lang="en" page="story" w={newsWords("en")} />; }
