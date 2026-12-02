import { NotePage, noteMetadata, type NoteParams } from "@/components/notesRoute";
import { noteParams } from "@/data/notes";

export const dynamicParams = false;

export function generateStaticParams() {
  return noteParams("static");
}

export function generateMetadata({ params }: { params: NoteParams }) {
  return noteMetadata("static", params);
}

export default function Page({ params }: { params: NoteParams }) {
  return <NotePage area="static" params={params} />;
}
