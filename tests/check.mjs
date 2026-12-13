import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
});
const p = await browser.newPage({ viewport: { width: 1500, height: 850 } });
const errors = [];
p.setDefaultTimeout(15000);
p.on("pageerror", (e) => errors.push(e.stack));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const click = (s) => p.locator(s).click(),
  button = (s) => p.getByRole("button", { name: s, exact: true }).click();
const wait = (t) => p.waitForTimeout(t);
const dir = process.env.SCREENSHOTS || "screenshots";
mkdirSync(dir, { recursive: true });
const snap = async (n) => {
  await wait(850);
  await p.screenshot({ path: dir + "/" + n + ".png" });
};
const clock = async () => p.locator("#clock").innerText();
const png = () => p.locator("#map").evaluate((m) => m.toDataURL().slice(-8000));
try {
  if (process.env.OFFLINE)
    await p.route("**/*", (r) =>
      r.request().isNavigationRequest()
        ? r.fulfill({ path: "bundle/Eldoria.html", contentType: "text/html" })
        : r.abort(),
    );
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.waitForSelector("#crest svg", { state: "attached" });
  await snap("home");
  await p.mouse.click(875, 310);
  await p.waitForSelector("aside canvas");
  await snap("capital");
  await button("Приблизить");
  await snap("close");
  await click("#compass");
  await snap("overview");
  await click("#layers");
  const layers = new Set();
  for (const name of [
    "Политическая",
    "Биомы",
    "Народы",
    "Высоты",
    "Температура",
    "Влажность",
    "Физическая",
  ]) {
    await button(name);
    await wait(200);
    assert.equal(await p.locator("aside .active").innerText(), name);
    layers.add(await p.locator("#map").evaluate((m) => m.toDataURL().length));
  }
  assert.equal(layers.size, 7);
  await button("Политическая");
  await snap("political");
  await button("Физическая");
  await click("#search");
  await p.locator("aside input").fill("Столица");
  assert.equal(await p.locator("aside div button").count(), 9);
  await p.locator("aside div button").first().click();
  await button("Приблизить");
  await click("#clock");
  await p.getByLabel("Час суток").fill("23");
  await click(".close");
  await snap("night");
  assert.match(await clock(), /23:00/);
  await click("#save");
  await button("Сохранить мир");
  const saved = await p.evaluate(() => localStorage.getItem("eldoria.v1"));
  assert.ok(saved.includes("Лесной край"));
  const download = p.waitForEvent("download");
  await button("Весь мир · PNG");
  assert.match((await download).suggestedFilename(), /png$/);
  await click("#title");
  await p
    .getByLabel("Образ мира")
    .selectOption({ label: "Мир тысячи островов" });
  await p.getByLabel("Ключ генерации").fill("Север");
  await p.getByLabel("Название мира").fill("Острова");
  await button("Создать мир");
  await p.waitForFunction(
    () =>
      document.querySelector("strong").innerText.toLowerCase() === "острова",
  );
  await click("#compass");
  await wait(1000);
  await click("#save");
  await button("Загрузить мир");
  await p.waitForFunction(
    () =>
      document.querySelector("strong").innerText.toLowerCase() === "эльдория",
  );
  assert.match(await clock(), /23:00/);
  await click("#clock");
  await p.getByLabel("Час суток").fill("12");
  await click(".close");
  for (const label of ["Дождь", "Гроза", "Снег", "Туман", "Ясно"]) {
    await click("#clock");
    await p.getByLabel("Погода", { exact: true }).selectOption({ label });
    await wait(100);
    await click(".close");
  }
  await click("#book");
  await p.getByLabel("Раздел").selectOption({ label: "Достопримечательности" });
  await p.locator("aside div button").first().click();
  assert.ok(await p.isVisible("aside canvas"));
  await click(".close");
  await click("#mapToggle");
  assert.ok(await p.isVisible("#mini"));
  await click("#mapToggle");
  await click("#gear");
  await p.getByLabel("Громкость").fill("15");
  await p.getByLabel("Громкость").fill("0");
  await p.getByLabel("Анимации").uncheck();
  await click(".close");
  await wait(1000);
  const a = await png();
  await p.mouse.move(400, 200);
  await p.mouse.down();
  await p.mouse.move(550, 250);
  await p.mouse.up();
  await wait(100);
  assert.notEqual(a, await png());
  await p.keyboard.down("d");
  await wait(400);
  await p.keyboard.up("d");
  await p.mouse.wheel(0, 200);
  await wait(900);
  await click("#gear");
  await p.getByLabel("Анимации").check();
  await click(".close");
  await p.setViewportSize({ width: 2560, height: 1440 });
  await wait(1300);
  const fps = () =>
    p.evaluate(
      () =>
        new Promise((resolve) => {
          let n = 0,
            start = performance.now();
          function loop(now) {
            if (now - start >= 2000)
              resolve(Math.round((1000 * n) / (now - start)));
            else {
              n++;
              requestAnimationFrame(loop);
            }
          }
          requestAnimationFrame(loop);
        }),
    );
  console.log("2560x1440 static camera fps", await fps());
  await p.keyboard.down("a");
  console.log("moving fps", await fps());
  await p.keyboard.up("a");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  console.log(errors);
  await browser.close();
}
