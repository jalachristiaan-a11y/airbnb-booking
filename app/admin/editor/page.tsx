import LandingExperience from "@/app/LandingExperience";
import { getLandingMarkup } from "@/app/landing-markup";

export const dynamic = "force-dynamic";

export default async function WebsiteEditorPage() {
  return <LandingExperience markup={await getLandingMarkup()} editorMode />;
}
