import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import ToursExperience from "../ToursExperience";

export const dynamic = "force-dynamic";

async function findToursFile() {
  // The workspace can be opened from either the project folder or its parent.
  // Ignore the App Router directory named app/tours.html; we need the root HTML file.
  const candidates = [
    path.join(process.cwd(), "tours.html"),
    path.join(process.cwd(), "app", "tours.html"),
  ];
  for (const candidate of candidates) {
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error("Could not locate the project's root tours.html file. Run npm from the project folder.");
}

export default async function ToursPage() {
  const html = await readFile(await findToursFile(), "utf8");
  const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
  const body = html.match(/<body>([\s\S]*?)<\/body>/)?.[1] ?? "";
  return <ToursExperience markup={`<style>${style}</style>${body}`} />;
}
