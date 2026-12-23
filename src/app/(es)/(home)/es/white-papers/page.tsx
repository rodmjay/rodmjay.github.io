import { Papers, papersMeta } from "@/zones/papers/Papers";

export const generateMetadata = () => papersMeta("es");
export default function Page() { return <Papers lang="es" />; }
