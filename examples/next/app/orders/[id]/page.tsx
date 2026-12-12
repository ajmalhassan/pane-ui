import { Orders } from "../../shopping";
export const metadata = { title: "Order details" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Orders id={(await params).id} />;
}
