import { indexMeta, newsWords } from "@/rvp/news/Layout";
import { News } from "@/rvp/news/Pages";

export const generateMetadata = () => indexMeta("es");
export default function Page() { return <News lang="es" page="systems" w={newsWords("es")} />; }
