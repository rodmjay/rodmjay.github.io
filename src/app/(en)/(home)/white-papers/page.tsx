import { Papers, papersMeta } from "@/zones/papers/Papers";

export const generateMetadata = () => papersMeta("en");
export default function Page() { return <Papers lang="en" />; }
