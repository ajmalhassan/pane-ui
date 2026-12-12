import { notFound } from "next/navigation";
import { bySlug, products } from "../../market";
import { ProductDetail } from "../../shopping";
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  return { title: bySlug((await params).slug)?.name || "Product unavailable" };
}
export default async function Detail({ params }: Props) {
  const product = bySlug((await params).slug);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}
