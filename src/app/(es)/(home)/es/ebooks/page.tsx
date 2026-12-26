import { Ebooks, ebooksMeta } from "@/zones/papers/Ebooks";

export const generateMetadata = () => ebooksMeta("es");
export default function Page() { return <Ebooks lang="es" />; }
