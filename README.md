# Energy Usage Optimizer

An illustrative calculator for facility and data center energy use. It runs entirely in the browser, with no meter, billing-account connection, data submission or live grid feed. Results are not a quote or measurement. The original model uses a 12%, 9% and 4% split of the monthly energy bill, and a fixed assumed 25% reduction in kWh at 0.4 kg CO₂ per kWh. Each billing component is rounded to whole USD before summing, and the resulting total divided by the bill is rounded to a whole percent. For a fictional USD 10 bill the display is USD 2 (20%), not 25%; CO₂ is separately rounded to whole tonnes. The calculator retains USD model amounts; language changes only the displayed number format. A dash is shown when a rate or percentage cannot be computed from zero. The average billed cost is bill ÷ kWh, not a marginal tariff. Shifting peak loads can reduce costs without reducing total kWh. The nominal 25% combined billing components and independently assumed 25% energy reduction are not evidence of equal actual savings; check the tariff schedule, demand charges and metered consumption.

- [English](https://ziontechgroup.com/energy-usage-optimizer/)
- [Português (Brasil)](https://ziontechgroup.com/energy-usage-optimizer/index-pt-br.html)
- [Español](https://ziontechgroup.com/energy-usage-optimizer/index-es.html)
- [Français](https://ziontechgroup.com/energy-usage-optimizer/index-fr.html)
- [Deutsch](https://ziontechgroup.com/energy-usage-optimizer/index-de.html)

Part of the [Zion App Network](https://ziontechgroup.com/apps/). Related tools: [Energy Sentinel](https://ziontechgroup.com/zion-ai-energy-sentinel/) and [Green Cloud Picker](https://ziontechgroup.com/green-cloud-picker/).

The browser rejects negative, non-finite or unsupported out-of-range inputs before displaying estimates. Blank inputs retain the original zero convention, not proof of zero consumption or spending. Negative credits/net generation are outside the illustration. A separate fictional Cloud Budget Guard review uses recorded spending, not estimated savings; no energy data is transferred: [en](https://ziontechgroup.com/cloud-budget-guard/) · [pt-BR](https://ziontechgroup.com/cloud-budget-guard/pt/) · [es](https://ziontechgroup.com/cloud-budget-guard/es/) · [fr](https://ziontechgroup.com/cloud-budget-guard/fr/) · [de](https://ziontechgroup.com/cloud-budget-guard/de/).

## Development
Edit `locales.json` and run `node scripts/render.mjs`; use `--check` to verify committed pages. Run `node --test tests/numerical.test.mjs` for the numerical model check. CI also runs both viewports in five languages with local Chromium fixtures.

© 2026 Zion Tech Group
