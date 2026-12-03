import type { Metadata } from "next";
import Experience from "@/components/experience";
import { datasetFacts } from "@/lib/dataset-facts";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: "/" });

const int = new Intl.NumberFormat("en-US");
const facts = datasetFacts();

/**
 * The volume is a canvas, so the page's one heading and its intro are server-rendered for screen
 * readers and crawlers, visually hidden. The client app's visible titles are not headings.
 */
export default function Home() {
  return (
    <Experience>
      <h1 className="sr-only">{SITE_NAME}</h1>
      <p className="sr-only">
        Walk through a real cubic millimetre of mouse visual cortex in 3D: {int.format(facts.neuronCount)} real neurons and{" "}
        {int.format(facts.synapseCount)} real synapses from the MICrONS minnie65 volume. The wiring is measured, and a toy
        spiking simulation runs on it live in your browser.
      </p>
    </Experience>
  );
}
