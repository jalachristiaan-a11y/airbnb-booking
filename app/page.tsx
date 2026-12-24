import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import LandingExperience from "./LandingExperience";

export const dynamic = "force-dynamic";

async function findLandingFile() {
  const candidates = [
    path.join(process.cwd(), "index.html"),
    path.join(process.cwd(), "app", "index.html"),
  ];
  for (const candidate of candidates) {
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error("Could not locate the project's root index.html file. Run npm from the project folder.");
}

export default async function HomePage() {
  const html = await readFile(await findLandingFile(), "utf8");
  const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
  const body = html.match(/<body>([\s\S]*?)<\/body>/)?.[1] ?? "";
  return <LandingExperience markup={`<style>${style}</style>${body}`} />;
}
