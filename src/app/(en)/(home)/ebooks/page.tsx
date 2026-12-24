import { Ebooks, ebooksMeta } from "@/zones/papers/Ebooks";

export const generateMetadata = () => ebooksMeta("en");
export default function Page() { return <Ebooks lang="en" />; }
