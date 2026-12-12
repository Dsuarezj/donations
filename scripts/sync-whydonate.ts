import { readFile, writeFile } from "node:fs/promises";
import { fetchWhyDonate } from "../src/gateways/whydonate.ts";

const CAMPAIGN_PATH = new URL("../src/data/campaign.json", import.meta.url);
const SITE_CONFIG_PATH = new URL("../src/config/site.ts", import.meta.url);

const siteConfig = await readFile(SITE_CONFIG_PATH, "utf8");
const urlMatch = siteConfig.match(/WHYDONATE_URL\s*=\s*"([^"]+)"/);
if (!urlMatch) {
  throw new Error("Could not find WHYDONATE_URL in src/config/site.ts.");
}

const snapshot = await fetchWhyDonate(urlMatch[1]);
const rows = JSON.parse(await readFile(CAMPAIGN_PATH, "utf8"));
const today = new Date().toISOString().slice(0, 10);

const updated = rows.map((campaign: Record<string, unknown>) => {
  if (campaign.id !== "main") {
    return campaign;
  }
  return {
    ...campaign,
    currency: snapshot.currency,
    raised: snapshot.raised,
    donors: snapshot.donors,
    goal: snapshot.goal > 0 ? snapshot.goal : campaign.goal,
    status: snapshot.raised > 0 && campaign.status === "starting" ? "active" : campaign.status,
    updated_on: today
  };
});

await writeFile(CAMPAIGN_PATH, `${JSON.stringify(updated, null, 2)}\n`);
console.log(`WhyDonate synced: ${snapshot.raised} ${snapshot.currency}, ${snapshot.donors} donors`);
