import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCatalogSearchPath,
  buildChatMessages,
  parseBoundedInteger,
  parseCatalogProducts,
  parseDietaryRestrictions,
  parseGeminiTextResponse,
  parsePositiveQuantity,
  parseShoppingList,
  validateOptionalText,
} from "./ai-assistant.ts";

test("keeps chat requests within the server history and content limits", () => {
  const history = Array.from({ length: 22 }, (_, index) => ({
    role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
    text: `message ${index}`,
  }));
  const messages = buildChatMessages(history, "latest question");

  assert.equal(messages.length, 20);
  assert.equal(messages.at(-1)?.text, "latest question");
  assert.ok(
    messages.reduce((sum, message) => sum + message.text.length, 0) <= 12_000,
  );
  assert.throws(() => buildChatMessages([], " "));
  assert.throws(() => buildChatMessages([], "x".repeat(4_001)));
});

test("parses shopping items and validates plan and quantity limits", () => {
  assert.deepEqual(parseShoppingList("Apples | 6 pieces\nMilk\n"), [
    { name: "Apples", quantity: "6 pieces" },
    { name: "Milk" },
  ]);
  assert.throws(() => parseShoppingList(" | missing name"));
  assert.throws(() =>
    parseShoppingList(Array.from({ length: 51 }, () => "item").join("\n")),
  );
  assert.deepEqual(parseDietaryRestrictions("Vegetarian\n\nNut-free"), [
    "Vegetarian",
    "Nut-free",
  ]);
  assert.throws(() => parseBoundedInteger("15", "Days", 1, 14));
  assert.equal(parseBoundedInteger("3", "Days", 1, 14), 3);
  assert.equal(parsePositiveQuantity("0.5"), 0.5);
  assert.throws(() => parsePositiveQuantity("0"));
  assert.equal(
    validateOptionalText("  balanced  ", "Preferences", 20),
    "balanced",
  );
  assert.throws(() => validateOptionalText("x".repeat(21), "Preferences", 20));
});

test("validates actual AI responses and excludes inactive or out-of-stock products", () => {
  assert.deepEqual(
    parseGeminiTextResponse({
      text: "  Use seasonal vegetables. ",
      model: "gemini-test",
    }),
    { text: "Use seasonal vegetables.", model: "gemini-test" },
  );
  assert.throws(() =>
    parseGeminiTextResponse({ text: "", model: "gemini-test" }),
  );

  const products = parseCatalogProducts({
    products: [
      {
        _id: "product-1",
        name: "Fresh apples",
        slug: "fresh-apples",
        price: 4.5,
        discountPrice: 3.75,
        unit: "kg",
        stock: 8,
        images: [
          "https://images.example.test/apples.jpg",
          "data:image/png;base64,x",
        ],
        isActive: true,
      },
      {
        _id: "product-2",
        name: "Unavailable product",
        slug: "unavailable",
        price: 1,
        unit: "piece",
        stock: 0,
        isActive: true,
      },
      {
        _id: "product-3",
        name: "Inactive product",
        slug: "inactive",
        price: 1,
        unit: "piece",
        stock: 2,
        isActive: false,
      },
    ],
  });
  assert.equal(products.length, 1);
  assert.equal(products[0]?.discountPrice, 3.75);
  assert.deepEqual(products[0]?.images, [
    "https://images.example.test/apples.jpg",
  ]);
});

test("builds a bounded catalog search URL", () => {
  const path = buildCatalogSearchPath("fresh apples");
  assert.match(path, /^\/api\/products\?/);
  assert.equal(
    new URLSearchParams(path.split("?")[1]).get("search"),
    "fresh apples",
  );
  assert.throws(() => buildCatalogSearchPath("x".repeat(201)));
});
