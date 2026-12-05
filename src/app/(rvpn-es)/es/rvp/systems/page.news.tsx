import { SystemsIndex, indexMeta } from "@/rvp/news/Pages";

export const generateMetadata = () => indexMeta("es");
export default function Page() { return <SystemsIndex lang="es" />; }
