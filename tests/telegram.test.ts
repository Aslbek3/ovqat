// Telegram'ni aniqlash platformaga emas, initData'ga qarab:  npm test
import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { getTg } from "../lib/telegram";

const g = globalThis as unknown as { window?: unknown };
const setTg = (webApp: Record<string, unknown> | undefined) => (g.window = { Telegram: webApp ? { WebApp: webApp } : undefined });
afterEach(() => delete g.window);

describe("Telegram'ni aniqlash (initData bo'yicha)", () => {
  test("telefon, Desktop va Web — initData bor bo'lsa Telegram deb tan olinadi", () => {
    for (const platform of ["android", "ios", "tdesktop", "macos", "weba", "webk", "unigram", "unknown"]) {
      setTg({ platform, initData: "user=%7B%7D&hash=abc" });
      assert.ok(getTg(), `platform=${platform}`);
    }
  });

  test("oddiy brauzer: skript yuklangan, lekin initData bo'sh — Telegram emas", () => {
    for (const platform of ["unknown", "android", "tdesktop", "weba"]) {
      setTg({ platform, initData: "" });
      assert.equal(getTg(), null, `platform=${platform}`);
    }
    setTg({ platform: "unknown" });
    assert.equal(getTg(), null);
    setTg(undefined);
    assert.equal(getTg(), null);
  });

  test("window yo'q (server) — null", () => {
    delete g.window;
    assert.equal(getTg(), null);
  });
});