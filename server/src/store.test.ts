import assert from "node:assert/strict";
import test from "node:test";
import { derivePattern, searchPeople } from "./store.js";

test("search is intentional and rejects wildcard harvesting", () => {
  assert.equal(searchPeople("*").length, 0);
  assert.equal(searchPeople("r").length, 0);
  assert.equal(searchPeople("Rahul").length, 1);
});

test("pattern rules require independent context", () => {
  assert.equal(
    derivePattern({
      id: "test",
      fullName: "Test Person",
      handle: "@test",
      socialPlatform: "Other",
      city: "",
      knownCount: 8,
      vouchCount: 1,
      introduceCount: 0,
      willNotVouchCount: 3,
      independentBranchCount: 1,
    }),
    "LIMITED_CONTEXT",
  );
});
