import type { Metadata } from "next";
import { HomeView } from "@/components/home/home-view";
import { pageMetadata, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: "/" });

/** The volume first, then the page's one heading and its crawlable copy (components/home/home-view.tsx). */
export default function Home() {
  return <HomeView />;
}
