import LandingExperience from "./LandingExperience";
import { getLandingMarkup } from "./landing-markup";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  return <LandingExperience markup={await getLandingMarkup()} />;
}
