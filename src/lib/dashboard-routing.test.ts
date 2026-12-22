import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyDashboardProfile,
  getDashboardRedirect,
} from "./dashboard-routing.ts";

function profile(
  role: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: "profile-1",
    role,
    isActive: true,
    isApproved: true,
    ...overrides,
  };
}

test("redirects each verified role to its dashboard", () => {
  const cases = [
    ["customer", "/dashboard/customer"],
    ["admin", "/dashboard/admin"],
    ["store_manager", "/dashboard/store"],
  ] as const;

  for (const [role, destination] of cases) {
    const access = classifyDashboardProfile(profile(role));
    assert.equal(getDashboardRedirect("/dashboard", access), destination);
  }
});

test("routes unapproved managers to the pending-approval screen", () => {
  const access = classifyDashboardProfile(
    profile("store_manager", { isApproved: false }),
  );

  assert.equal(access, "pending_approval");
  assert.equal(
    getDashboardRedirect("/dashboard", access),
    "/dashboard/pending-approval",
  );
  assert.equal(
    getDashboardRedirect("/dashboard/pending-approval", access),
    null,
  );
});

test("does not grant access for inactive, unknown, or malformed profiles", () => {
  const inactive = classifyDashboardProfile(
    profile("customer", { isActive: false }),
  );
  const unknown = classifyDashboardProfile(profile("support"));
  const malformed = classifyDashboardProfile({ role: "admin", isActive: true });

  assert.equal(inactive, "inactive");
  assert.equal(unknown, "invalid");
  assert.equal(malformed, "invalid");
  assert.equal(getDashboardRedirect("/dashboard", inactive), null);
  assert.equal(getDashboardRedirect("/dashboard", unknown), null);
});

test("redirects users away from dashboards for other roles", () => {
  const access = classifyDashboardProfile(profile("customer"));

  assert.equal(
    getDashboardRedirect("/dashboard/admin", access),
    "/dashboard/customer",
  );
});
