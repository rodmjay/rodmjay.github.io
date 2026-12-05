import { homeMeta, newsWords } from "@/rvp/news/Layout";
import { News } from "@/rvp/news/Pages";

export const generateMetadata = () => homeMeta("es");
export default function Page() { return <News lang="es" page="home" w={newsWords("es")} />; }
