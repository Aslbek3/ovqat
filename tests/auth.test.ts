// initData tekshiruvi, dev rejimi va webhook sirli kaliti:  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { DEV_USER_HEADER, HttpError, INIT_DATA_HEADER, authenticate, verifyInitData } from "../lib/auth";
import { secretOk } from "../lib/bot-handler";
import { signInitData } from "./helpers/db";

const TOKEN = "123456:TEST-TOKEN";
const req = (headers: Record<string, string>) => new Request("http://x/api/me", { headers });

describe("initData tekshiruvi", () => {
  test("to'g'ri imzo — foydalanuvchi va start_param qaytadi", () => {
    const r = verifyInitData(signInitData({ botToken: TOKEN, userId: 424242, firstName: "Dilnoza", startParam: "ABC234" }), TOKEN);
    assert.ok(r.ok);
    if (r.ok) {
      assert.equal(r.user.id, "424242");
      assert.equal(r.user.name, "Dilnoza User");
      assert.equal(r.startParam, "ABC234");
    }
  });

  test("soxta: boshqa token bilan imzolangan", () => {
    const r = verifyInitData(signInitData({ botToken: "999:OTHER", userId: 1 }), TOKEN);
    assert.deepEqual(r, { ok: false, reason: "hash" });
  });

  test("soxta: ma'lumot imzodan keyin o'zgartirilgan (boshqa foydalanuvchi ID'si)", () => {
    const r = verifyInitData(signInitData({ botToken: TOKEN, userId: 1, tamper: true }), TOKEN);
    assert.deepEqual(r, { ok: false, reason: "hash" });
  });

  test("soxta: hash yo'q yoki buzilgan, bo'sh, token yo'q", () => {
    assert.equal(verifyInitData("", TOKEN).ok, false);
    assert.equal(verifyInitData(null, TOKEN).ok, false);
    assert.deepEqual(verifyInitData("auth_date=1&user=%7B%7D", TOKEN), { ok: false, reason: "format" });
    assert.deepEqual(verifyInitData("hash=zzzz&auth_date=1", TOKEN), { ok: false, reason: "format" });
    assert.equal(verifyInitData(signInitData({ botToken: TOKEN, userId: 1 }), "").ok, false, "BOT_TOKEN sozlanmagan bo'lsa — rad");
  });

  test("eskirgan: auth_date 24 soatdan eski", () => {
    const now = Date.now();
    const old = Math.floor(now / 1000) - 24 * 3600 - 10;
    assert.deepEqual(verifyInitData(signInitData({ botToken: TOKEN, userId: 1, authDate: old }), TOKEN, now), { ok: false, reason: "expired" });
    const fresh = Math.floor(now / 1000) - 23 * 3600;
    assert.equal(verifyInitData(signInitData({ botToken: TOKEN, userId: 1, authDate: fresh }), TOKEN, now).ok, true);
  });

  test("kelajakdagi auth_date rad etiladi", () => {
    const future = Math.floor(Date.now() / 1000) + 3600;
    assert.deepEqual(verifyInitData(signInitData({ botToken: TOKEN, userId: 1, authDate: future }), TOKEN), { ok: false, reason: "expired" });
  });
});

describe("authenticate (so'rov darajasida)", () => {
  const saved = { token: process.env.BOT_TOKEN, env: process.env.NODE_ENV };
  const restore = () => {
    process.env.BOT_TOKEN = saved.token;
    (process.env as Record<string, string | undefined>).NODE_ENV = saved.env;
  };

  test("production: initData'siz — 401; soxta dev sarlavhasi ishlamaydi", () => {
    process.env.BOT_TOKEN = TOKEN;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      assert.throws(() => authenticate(req({})), (e) => e instanceof HttpError && e.status === 401);
      assert.throws(() => authenticate(req({ [DEV_USER_HEADER]: "5|Hacker" })), (e) => e instanceof HttpError && e.status === 401);
      assert.throws(() => authenticate(req({ [INIT_DATA_HEADER]: signInitData({ botToken: "x:y", userId: 5 }) })), (e) => e instanceof HttpError && e.status === 401);
      assert.equal(authenticate(req({ [INIT_DATA_HEADER]: signInitData({ botToken: TOKEN, userId: 5 }) })).id, "5");
    } finally {
      restore();
    }
  });

  test("development: soxta foydalanuvchiga ruxsat, lekin noto'g'ri initData baribir rad", () => {
    process.env.BOT_TOKEN = TOKEN;
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    try {
      assert.equal(authenticate(req({ [DEV_USER_HEADER]: "77|Dev Oshpaz" })).name, "Dev Oshpaz");
      assert.throws(() => authenticate(req({ [INIT_DATA_HEADER]: "hash=bad" })), (e) => e instanceof HttpError && e.status === 401);
    } finally {
      restore();
    }
  });
});

describe("webhook maxfiy kaliti", () => {
  test("faqat aynan mos kelsa o'tadi", () => {
    assert.equal(secretOk("s3cret", "s3cret"), true);
    assert.equal(secretOk("s3creT", "s3cret"), false);
    assert.equal(secretOk("s3cret!", "s3cret"), false);
    assert.equal(secretOk(null, "s3cret"), false);
    assert.equal(secretOk("", "s3cret"), false);
    assert.equal(secretOk("anything", ""), false, "WEBHOOK_SECRET bo'sh bo'lsa hamma rad etiladi");
  });
});