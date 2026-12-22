import assert from "node:assert/strict";
import { test } from "node:test";

type PublicEnvironment = {
  NEXT_PUBLIC_API_URL?: string;
  NEXT_PUBLIC_BETTER_AUTH_URL?: string;
};

const publicKeys = [
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_BETTER_AUTH_URL",
] as const;
let importSequence = 0;

async function loadProductionConfig(environment: PublicEnvironment) {
  const keys = ["NODE_ENV", ...publicKeys];
  const previous = new Map(keys.map((key) => [key, process.env[key]]));

  Reflect.set(process.env, "NODE_ENV", "production");
  for (const key of publicKeys) {
    const value = environment[key];
    if (value === undefined) {
      Reflect.deleteProperty(process.env, key);
    } else {
      Reflect.set(process.env, key, value);
    }
  }

  const configUrl = new URL("../../next.config.js", import.meta.url);
  configUrl.searchParams.set("test", String(importSequence++));
  try {
    return await import(configUrl.href);
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) {
        Reflect.deleteProperty(process.env, key);
      } else {
        Reflect.set(process.env, key, value);
      }
    }
  }
}

const validProductionEnvironment: Required<PublicEnvironment> = {
  NEXT_PUBLIC_API_URL: "https://api.greenbasket.example",
  NEXT_PUBLIC_BETTER_AUTH_URL: "https://api.greenbasket.example/api/auth",
};

test("production config accepts same-origin HTTPS API and auth URLs", async () => {
  const config = await loadProductionConfig(validProductionEnvironment);
  assert.equal(config.default.rewrites, undefined);
});

test("production config requires both public backend URLs", async () => {
  await assert.rejects(
    loadProductionConfig({
      NEXT_PUBLIC_BETTER_AUTH_URL:
        validProductionEnvironment.NEXT_PUBLIC_BETTER_AUTH_URL,
    }),
    /NEXT_PUBLIC_API_URL must be configured/,
  );
  await assert.rejects(
    loadProductionConfig({
      NEXT_PUBLIC_API_URL: validProductionEnvironment.NEXT_PUBLIC_API_URL,
    }),
    /NEXT_PUBLIC_BETTER_AUTH_URL must be configured/,
  );
});

test("production config rejects HTTP API URLs and mismatched auth origins", async () => {
  await assert.rejects(
    loadProductionConfig({
      ...validProductionEnvironment,
      NEXT_PUBLIC_API_URL: "http://api.greenbasket.example",
    }),
    /NEXT_PUBLIC_API_URL must be an HTTPS URL/,
  );
  await assert.rejects(
    loadProductionConfig({
      ...validProductionEnvironment,
      NEXT_PUBLIC_BETTER_AUTH_URL: "https://auth.greenbasket.example/api/auth",
    }),
    /NEXT_PUBLIC_BETTER_AUTH_URL must use the NEXT_PUBLIC_API_URL origin/,
  );
});
