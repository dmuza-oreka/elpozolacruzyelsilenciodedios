import { loadChapters } from "@/lib/load-chapters";
import BookReader from "@/components/BookReader";

export default function Home() {
  const chapters = loadChapters();

  return <BookReader chapters={chapters} />;
}
