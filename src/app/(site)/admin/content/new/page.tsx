import { notFound } from "next/navigation";
import { ITEM_TYPES, type ItemType } from "@/content/schemas";
import { NewItem } from "@/features/admin/ItemEditor";

export default async function NewItemPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  if (!ITEM_TYPES.includes(type as ItemType)) notFound();
  return <NewItem type={type as ItemType} />;
}
