import { ABOUT, FAQ, HOW_IT_WORKS, INTRO } from "@/lib/home-content";
import { llmsFullTxt, llmsTxt, ROOT_URL } from "@/lib/seo-kit";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

const details = [INTRO, ...ABOUT].join("\n\n");

/** /llms.txt: what the site is and where to read more. */
export function llmsIndex(): string {
  return llmsTxt({
    name: SITE_NAME,
    summary: SITE_DESCRIPTION,
    details,
    sections: [
      {
        title: "Pages",
        links: [
          { title: SITE_NAME, url: siteUrl("/"), description: "the 3D volume, with About, How it works and FAQ" },
          { title: "About", url: siteUrl("/about"), description: "the data, its provenance, the simulation's parameters and caveats" },
          { title: "Full text", url: siteUrl("/llms-full.txt"), description: "the home page's copy as plain Markdown" },
        ],
      },
      {
        title: "About the author",
        links: [{ title: "badcodes.dev", url: ROOT_URL, description: "the other apps by the same author" }],
      },
    ],
  });
}

/** /llms-full.txt: the home page's copy itself. */
export function llmsFull(): string {
  return llmsFullTxt({
    name: SITE_NAME,
    summary: SITE_DESCRIPTION,
    details,
    sections: [
      { title: "How it works", entries: HOW_IT_WORKS.map((step) => ({ title: step.title, body: step.body })) },
      { title: "FAQ", entries: FAQ.map((item) => ({ title: item.question, body: item.answer })) },
    ],
  });
}
