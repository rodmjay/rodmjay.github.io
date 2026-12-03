import { NewsHome, homeMeta } from "@/rvp/news/Pages";

export const generateMetadata = () => homeMeta("es");
export default function Page() { return <NewsHome lang="es" />; }
