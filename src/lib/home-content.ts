/**
 * The home page's crawlable copy: the visible intro, About, How it works and FAQ, the FAQPage
 * JSON-LD and llms-full.txt all read from here, so they can never say different things. Every claim
 * is backed by the code; the comment on each names where, and home-seo.test.ts holds them to it.
 * Server only: the numbers are read from public/data at build time (datasetFacts reads the disk).
 */

import { DEFAULT_PARAMS } from "@/engine/sim/model";
import { datasetFacts } from "@/lib/dataset-facts";

export type FaqItem = { question: string; answer: string };

const int = new Intl.NumberFormat("en-US");
const facts = datasetFacts();
const neurons = int.format(facts.neuronCount);
const synapses = int.format(facts.synapseCount);

// public/data/manifest.json (neuronCount, synapses.count, credits).
export const INTRO =
  `Walk through a real cubic millimetre of mouse visual cortex in 3D: ${neurons} real neurons and ${synapses} real ` +
  "synapses from the MICrONS minnie65 volume. The wiring is measured, and a toy spiking simulation runs on it live in " +
  "your browser.";

export const ABOUT: string[] = [
  // credits.dataset in the manifest; the excitatory and inhibitory split from neurons.bin (datasetFacts).
  "The volume is minnie65, the cubic millimetre of mouse visual cortex that the MICrONS project mapped with electron " +
    `microscopy down to its individual synapses. This site draws ${neurons} of its proofread neurons, ` +
    `${int.format(facts.excitatory)} excitatory and ${int.format(facts.inhibitory)} inhibitory, as glowing ribbons that ` +
    `follow each cell's real skeleton, wired together by the ${synapses} synapses measured between them.`,
  // src/engine/sim/model.ts: leaky integrate-and-fire, DEFAULT_PARAMS.slowMo applied to travel time only.
  "The activity on top is invented. Every cell is a leaky integrate-and-fire unit, and a spike travels down the " +
    `cell's real axon to its real synapses, slowed ${int.format(DEFAULT_PARAMS.slowMo)} times so you can watch it ` +
    "arrive. It shows the wiring, not a prediction of what a mouse's cortex does. The data is " +
    `${facts.credits.licence} from the MICrONS Consortium, and the About page lists every source, parameter and caveat.`,
];

export const HOW_IT_WORKS: { title: string; body: string }[] = [
  {
    title: "Look around",
    // app.ts loadDataset("/data"); tour.ts plays once per visitor; fly.ts WASD, Q/E and drag to look;
    // hud/touch-pad.tsx Move and Look sticks.
    body:
      "The page loads the packed skeletons and synapse table from this site and opens on a slow drift past one " +
      "neuron, with a short intro tour on your first visit. Drag to look around and fly with W, A, S and D, with Q " +
      "and E for down and up. On a phone, the left thumb moves and the right thumb looks.",
  },
  {
    title: "Pick a cell",
    // picker.ts click; hud/panels.tsx rows Layer, Depth, Cable, Synapses, Root id; engine/search.ts queries.
    body:
      "Click a cell body to see its type, cortical layer, depth below the brain's surface, cable length and synapse " +
      "counts, or find one by root id, cell type or layer.",
  },
  {
    title: "Fire it",
    // picker.ts Space and double-click emit stimulate, KeyR emits ride; hud/cascade.tsx counts hops.
    body:
      "Press Space or double-click to stimulate the selected cell. Its spike runs down the axon, and the cells it " +
      "reaches can fire in turn, a cascade counted hop by hop. Press R to ride the next spike from inside the axon.",
  },
  {
    title: "Follow a story",
    // stories.ts titles; hud/share.tsx copy link; app.ts KeyP saves a screenshot.
    body:
      "Four guided stories fly you through the data: a basket cell silencing its neighbours, the longest axon in the " +
      "volume, layer 4 feeding layer 2/3, and one cell's whole world. Copy a link to share the exact view, or press P " +
      "to save a screenshot.",
  },
];

export const FAQ: FaqItem[] = [
  {
    question: "Is this real brain data?",
    // Skeletons and cell table from the public release (about/sections.tsx TheData); weights in DEFAULT_PARAMS.
    answer:
      "Yes, for the structure. The neurons, their shapes and the synapses between them come from the public MICrONS " +
      "minnie65 release, and every skeleton was proofread by a person who checked the automatic tracing. Only the " +
      "activity is simulated, with simple point neurons and round-number weights.",
  },
  {
    question: "What does the simulation leave out?",
    // about/sections.tsx Honest caveats; DEFAULT_PARAMS.conductionMps.
    answer:
      "There is no dendritic computation, so a synapse far out on a branch counts the same as one at the cell body. " +
      `The data has no myelination, so one conduction velocity of ${DEFAULT_PARAMS.conductionMps} m/s stands in for ` +
      "every axon, and nothing is fitted to recordings.",
  },
  {
    question: "What does my browser need?",
    // experience.tsx canDraw; sim/index.ts GPU compute on WebGPU, sim/cpu.ts Web Worker otherwise.
    answer:
      "WebGPU or WebGL 2. With WebGPU the simulation runs as compute shaders on the graphics chip; without it the " +
      "app switches to a lighter WebGL 2 mode and runs the same model in a Web Worker. If neither is available, a " +
      "still frame from the live scene is shown instead.",
  },
  {
    question: "Does it respect reduced motion?",
    // experience.tsx: prefers-reduced-motion shows the still and "Enter anyway", saved as cmm-motion.
    answer:
      "Yes. When your device asks for reduced motion, the page shows a still frame and waits for you to choose " +
      "Enter anyway. That choice is remembered on this device.",
  },
  {
    question: "Can I share what I am looking at?",
    // engine/share.ts: the URL hash follows the camera and selection; a link from another data build is ignored.
    answer:
      "Yes. The address follows the camera and the selected cell, so copying it, or pressing Copy link, shares the " +
      "exact view. A link made against a different build of the data is ignored rather than selecting the wrong cell.",
  },
  {
    question: "What does the site keep about me?",
    // engine/prefs.ts and engine/audio/pref.ts are the only storage; data.ts the only fetch, from /data.
    answer:
      "Only your settings: quality, motion, sound and whether you have seen the intro tour, kept in this browser's " +
      "local storage. There is no account, and the neuron data is loaded from this site.",
  },
];
