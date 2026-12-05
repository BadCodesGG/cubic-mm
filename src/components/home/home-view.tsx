import Link from "next/link";
import { LINK, Section } from "@/components/about/section";
import Experience from "@/components/experience";
import { ABOUT, FAQ, HOW_IT_WORKS, INTRO } from "@/lib/home-content";
import { homeFaqJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { ROOT_URL } from "@/lib/seo-kit";
import { SITE_NAME } from "@/lib/site";

/**
 * The home page: the volume fills the first screen, then the heading, About, How it works and FAQ
 * follow below it, all server-rendered so crawlers and readers without JavaScript get the same text.
 * Kept apart from page.tsx so tests can render it. No in-page anchors: the app owns the URL hash.
 */
export function HomeView() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeFaqJsonLd()) }} />
      <main className="flex flex-1 flex-col">
        <Experience />
        <div className="mx-auto w-full max-w-3xl px-5 pb-12 pt-14 sm:px-8">
          <header className="pb-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-slate-400">Real neurons, real wiring</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">{SITE_NAME}</h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-300">{INTRO}</p>
          </header>

          <Section id="home-about" kicker="01 · About" title="What you are looking at">
            {ABOUT.map((p) => (
              <p key={p.slice(0, 32)}>{p}</p>
            ))}
            <p>
              <Link href="/about" className={LINK}>
                Read about the data, the simulation and its caveats
              </Link>
            </p>
          </Section>

          <Section id="how-it-works" kicker="02 · Getting around" title="How it works">
            <ol className="grid gap-3 sm:grid-cols-2">
              {HOW_IT_WORKS.map((step, i) => (
                <li key={step.title} className="rounded-[4px] border border-slate-500/25 bg-slate-900/30 px-4 py-3.5">
                  <h3 className="font-medium text-slate-100">
                    <span className="mr-2 font-mono text-[12px] text-cyan-200">{i + 1}</span>
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed">{step.body}</p>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="faq" kicker="03 · Questions" title="Frequently asked questions">
            <dl className="space-y-5">
              {FAQ.map((item) => (
                <div key={item.question}>
                  <dt className="font-medium text-slate-100">{item.question}</dt>
                  <dd className="mt-1">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </main>
      <footer className="border-t border-slate-500/20 py-6 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
        <a href={ROOT_URL} className={`${LINK} inline-flex min-h-6 items-center`}>
          Part of badcodes.dev
        </a>
      </footer>
    </>
  );
}
