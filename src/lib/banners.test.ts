import assert from "node:assert/strict";
import test from "node:test";
import { bannerInputSchema, parseBanners } from "./banners.ts";

const banner = {
  id: "banner-1",
  imageUrl: "https://cdn.example.test/banner.jpg",
  redirectUrl: "https://greenbasket.example.test/offers",
  altText: "Weekly grocery offers",
  sortOrder: 1,
  isActive: true,
};

test("parses safe banner records and validates admin URLs", () => {
  assert.deepEqual(parseBanners([banner]), [banner]);
  assert.equal(
    bannerInputSchema.safeParse({
      imageUrl: banner.imageUrl,
      redirectUrl: banner.redirectUrl,
      altText: banner.altText,
      sortOrder: 1,
      isActive: true,
    }).success,
    true,
  );
  assert.equal(
    bannerInputSchema.safeParse({
      imageUrl: banner.imageUrl,
      redirectUrl: "javascript:alert(1)",
      altText: banner.altText,
      sortOrder: 1,
      isActive: true,
    }).success,
    false,
  );
});

test("rejects malformed or unsafe public banner records", () => {
  assert.throws(() => parseBanners(null), /Banner data is invalid/);
  assert.throws(
    () => parseBanners([{ ...banner, redirectUrl: "javascript:alert(1)" }]),
    /Banner data is invalid/,
  );
});
