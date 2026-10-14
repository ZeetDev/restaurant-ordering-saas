const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const candidates = process.env.PATH.split(path.delimiter).map((p) =>
  path.join(p, "..", "playwright"),
);
const playwrightPath = candidates.find((p) => fs.existsSync(path.join(p, "package.json")));
if (!playwrightPath) throw new Error("Playwright is not in the verification command PATH");
const { chromium } = require(playwrightPath);
const output = __dirname;

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath:
      "C:/Users/ZEET/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe",
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|React|Error:/.test(message.text()))
      errors.push(message.text());
  });
  await page.goto("http://localhost:3000/floor-staff");
  await page.getByRole("heading", { name: "Tables & visits", exact: true }).waitFor();
  await page.getByRole("button", { name: "Open Table 1, Ready to serve", exact: true }).waitFor();
  await page.locator("time").waitFor();
  await page.waitForFunction(() =>
    Array.from(
      document.querySelectorAll('section[aria-label="Floor summary"] button [aria-hidden="true"]'),
    ).some((el) => el.textContent === "9"),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(output, "desktop.png"), fullPage: true });
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Desktop overflow",
  );
  await page.getByRole("button", { name: "Pick up order R-188 for Table 1", exact: true }).click();
  await page
    .getByRole("button", { name: "Mark served order R-188 for Table 1", exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Open Table 1, In delivery", exact: true }).count(),
    1,
  );
  await page
    .getByRole("button", { name: "Mark served order R-188 for Table 1", exact: true })
    .click();
  await page.getByRole("button", { name: "Pick up order R-191 for Table 10", exact: true }).click();
  await page.getByRole("button", { name: "Open Table 1, Active", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  assert.equal(
    await page
      .getByRole("dialog")
      .getByText(/Preview:.*Table 10/)
      .count(),
    0,
    "Table 10 confirmation leaked into Table 1",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Open Table 10, In delivery", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByText("Preview: R-191 for Table 10 marked picked up.", { exact: true })
    .waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page
    .getByRole("button", { name: "Complete 2 extra spoons for Table 12", exact: true })
    .click();
  assert.equal(
    await page
      .getByRole("button", { name: "Complete 2 extra spoons for Table 12", exact: true })
      .count(),
    0,
  );
  await page.getByRole("button", { name: "Open Table 4, Bill requested", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("dialog").screenshot({ path: path.join(output, "visit.png") });
  await page.getByRole("button", { name: "Hand bill to cashier", exact: true }).click();
  await page.getByRole("heading", { name: "Hand off Table 4 bill?" }).waitFor();
  await page.getByRole("dialog").screenshot({ path: path.join(output, "handoff.png") });
  await page.getByRole("button", { name: "Confirm handoff", exact: true }).click();
  await page.getByText("Bill with cashier", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.equal(
    await page.getByRole("button", { name: "Open Table 4, With cashier", exact: true }).count(),
    1,
  );
  assert(
    await page
      .getByRole("button", { name: "Open Table 4, With cashier", exact: true })
      .evaluate((e) => e === document.activeElement),
    "Dialog focus return",
  );
  await page.getByRole("tab", { name: /^Free/ }).click();
  await page
    .getByRole("tabpanel", { name: "All tables", exact: true })
    .waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Open Table 6, Free", exact: true }).click();
  await page.getByLabel("Number of guests").fill("9");
  assert(
    await page.getByRole("button", { name: "Start preview visit" }).isDisabled(),
    "Invalid guest count accepted",
  );
  await page.getByLabel("Number of guests").fill("3");
  await page.getByRole("button", { name: "Start preview visit" }).click();
  await page.getByText("PREVIEW-6", { exact: false }).waitFor();
  await page.getByLabel("Visit note", { exact: true }).fill("Guest requested an extra plate.");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await context.setOffline(true);
  await page.getByText("You’re offline.", { exact: false }).waitFor();
  assert(
    await page.getByRole("button", { name: "Request bill handoff" }).isDisabled(),
    "Offline action enabled",
  );
  await context.setOffline(false);
  await page.getByRole("button", { name: "Request bill handoff" }).waitFor();
  assert.equal(
    await page.getByLabel("Visit note", { exact: true }).inputValue(),
    "Guest requested an extra plate.",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("tab", { name: "All tables", exact: true }).click();
  await page.getByRole("tabpanel", { name: /^Free/ }).waitFor({ state: "hidden" });
  await page.getByLabel("Search table or visit").fill("Table 10");
  assert.equal(await page.getByRole("button", { name: /^Open Table/ }).count(), 1);
  await page.getByLabel("Search table or visit").fill("999");
  await page.getByRole("heading", { name: "No matching tables" }).waitFor();
  await page.getByRole("button", { name: "Show all tables", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: /^Open Table/ }).count(), 12);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.reload();
    await page.getByRole("heading", { name: "Tables & visits", exact: true }).waitFor();
    await page.locator("time").waitFor();
    await page.waitForFunction(() =>
      Array.from(
        document.querySelectorAll(
          'section[aria-label="Floor summary"] button [aria-hidden="true"]',
        ),
      ).some((el) => el.textContent === "9"),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Mobile overflow ${width}`,
    );
    await page.screenshot({ path: path.join(output, `mobile-${width}.png`), fullPage: true });
    await page.getByRole("button", { name: "Open floor navigation", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    console.log("Runtime errors before mobile dismissal:", errors);
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Open Table 10, Ready to serve", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Dialog overflow ${width}`,
    );
    await page
      .getByRole("dialog")
      .screenshot({ path: path.join(output, `mobile-visit-${width}.png`) });
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => localStorage.setItem("restaurant-color-mode", "dark"));
  await page.reload();
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
  await page.locator("time").waitFor();
  await page.waitForFunction(() =>
    Array.from(
      document.querySelectorAll('section[aria-label="Floor summary"] button [aria-hidden="true"]'),
    ).some((el) => el.textContent === "9"),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  const darkStatusContrast = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    const rgb = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
    };
    const luminance = (channels) =>
      channels
        .map((value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        })
        .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
    return Array.from(document.querySelectorAll('[data-slot="badge"], #floor-ready-title')).map(
      (element) => {
        const target = element.id ? element.closest("section").querySelector("li") : element;
        const style = getComputedStyle(target);
        const background = rgb(style.backgroundColor);
        const bg = luminance(background);
        const fg = luminance(rgb(style.color));
        return {
          label: target.textContent.trim().slice(0, 45),
          background,
          contrast: (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05),
        };
      },
    );
  });
  assert(
    darkStatusContrast.every((status) => Math.max(...status.background) < 100),
    "Light status surfaces remained in dark mode",
  );
  assert(
    darkStatusContrast.every((status) => status.contrast >= 4.5),
    "Dark status text contrast below AA",
  );
  console.log("Dark status surfaces and AA contrast:", darkStatusContrast);
  await page.screenshot({ path: path.join(output, "dark.png"), fullPage: true });
  assert.deepEqual(errors, [], "Browser runtime errors");
  console.log(
    "PASS: desktop/mobile render, task transitions, visit start/validation, notes, bill confirmation/lock, search/empty, offline recovery, navigation and focus return.",
  );
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
