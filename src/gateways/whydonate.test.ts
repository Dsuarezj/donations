import { describe, expect, it } from "vitest";
import { fetchWhyDonate, parseWhyDonateHtml } from "./whydonate";

const sampleHtml = `
<html>
  <head>
    <script type="application/json">{"slug":"help-ecuador","payload":{"data":{"result":{"currency_code":"usd","amount_target":5000,"donation":{"amount":100,"count":3,"offline_donation":{"amount":0}}}}},"donors":{"data":{"result":{"count":"3","result":[]}}}}</script>
  </head>
</html>
`;

describe("parseWhyDonateHtml", () => {
  it("should extract raised amount, donors count, currency and goal from WhyDonate HTML", () => {
    expect(parseWhyDonateHtml(sampleHtml)).toEqual({
      raised: 100,
      donors: 3,
      currency: "USD",
      goal: 5000
    });
  });

  it("should include offline donations in the raised total", () => {
    const htmlWithOffline = sampleHtml.replace('"offline_donation":{"amount":0}', '"offline_donation":{"amount":25}');
    expect(parseWhyDonateHtml(htmlWithOffline).raised).toBe(125);
  });

  it("should throw when WhyDonate data is missing from the HTML", () => {
    expect(() => parseWhyDonateHtml("<html><body>Empty</body></html>")).toThrow(/WhyDonate/);
  });
});

describe("fetchWhyDonate", () => {
  it("should fetch and parse the WhyDonate page", async () => {
    const fetcher = (async () => new Response(sampleHtml, { status: 200 })) as typeof fetch;
    expect(await fetchWhyDonate("https://whydonate.com/fundraising/test", fetcher)).toEqual({
      raised: 100,
      donors: 3,
      currency: "USD",
      goal: 5000
    });
  });

  it("should throw when the HTTP request fails", async () => {
    const fetcher = (async () => new Response("Not found", { status: 404 })) as typeof fetch;
    await expect(fetchWhyDonate("https://whydonate.com/fundraising/test", fetcher)).rejects.toThrow(/404/);
  });
});
