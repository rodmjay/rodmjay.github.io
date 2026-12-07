import { newsWords, storyMeta } from "@/rvp/news/Layout";
import { News } from "@/rvp/news/Pages";

export const generateMetadata = () => storyMeta("es");
export default function Page() { return <News lang="es" page="story" w={newsWords("es")} />; }
