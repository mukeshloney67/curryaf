import { NotePage, noteMetadata, type NoteParams } from "@/components/notesRoute";
import { noteParams } from "@/data/notes";

export const dynamicParams = false;

export function generateStaticParams() {
  return noteParams("jk");
}

export function generateMetadata({ params }: { params: NoteParams }) {
  return noteMetadata("jk", params);
}

export default function Page({ params }: { params: NoteParams }) {
  return <NotePage area="jk" params={params} />;
}
