export interface WhyDonateSnapshot {
  raised: number;
  donors: number;
  currency: string;
  goal: number;
}

interface WhyDonateEmbeddedData {
  payload?: {
    data?: {
      result?: {
        currency_code?: string;
        amount_target?: number;
        donation?: {
          amount?: number;
          count?: number;
          offline_donation?: { amount?: number };
        };
      };
    };
  };
  donors?: {
    data?: {
      result?: {
        count?: string | number;
      };
    };
  };
}

export function parseWhyDonateHtml(html: string): WhyDonateSnapshot {
  const scriptMatches = html.matchAll(/<script[^>]*>(\{[\s\S]*?\})<\/script>/g);
  for (const match of scriptMatches) {
    const rawJson = match[1];
    if (!rawJson.includes('"donors"') || !rawJson.includes('"payload"')) {
      continue;
    }
    const parsed = JSON.parse(rawJson) as WhyDonateEmbeddedData;
    const result = parsed.payload?.data?.result;
    if (!result?.donation) {
      continue;
    }
    const onlineAmount = Number(result.donation.amount ?? 0);
    const offlineAmount = Number(result.donation.offline_donation?.amount ?? 0);
    const donors = Number(result.donation.count ?? parsed.donors?.data?.result?.count ?? 0);
    const goal = Number(result.amount_target ?? 0);
    const currency = String(result.currency_code ?? "EUR").toUpperCase();
    return {
      raised: onlineAmount + offlineAmount,
      donors,
      currency,
      goal
    };
  }
  throw new Error("Could not find WhyDonate fundraising data in the HTML page.");
}

export async function fetchWhyDonate(url: string, fetcher: typeof fetch = fetch): Promise<WhyDonateSnapshot> {
  const response = await fetcher(url);
  if (!response.ok) {
    throw new Error(`Could not fetch WhyDonate page (HTTP ${response.status}).`);
  }
  return parseWhyDonateHtml(await response.text());
}
