import test from "node:test";
import assert from "node:assert/strict";
import { createDemoState, handleDemoRequest } from "../../demo/api.js";
import { seed } from "../../demo/seed.js";

function request(state, method, path, body = null) {
  return handleDemoRequest(state, method, path, { body, headers: {} });
}

function bootstrap(state) {
  const result = request(state, "GET", "/api/bootstrap");
  assert.equal(result.status, 200);
  return result.payload;
}

function editablePayload(entry) {
  return {
    sourceType: entry.sourceType,
    date: entry.date,
    memo: entry.memo,
    reference: entry.reference,
    adjustmentType: entry.adjustmentType,
    adjustmentReason: entry.adjustmentReason,
    version: entry.version,
    lines: entry.lines.map((line) => ({
      accountId: line.accountId,
      description: line.description,
      debitCents: line.debitCents,
      creditCents: line.creditCents,
    })),
  };
}

function findPostedEntry(state) {
  return bootstrap(state).entries.find(
    (entry) =>
      entry.status === "POSTED" && !entry.reversalOf && !entry.reversedBy && entry.lines.length >= 2,
  );
}

test("the demo can edit a posted entry in place", () => {
  const state = createDemoState(seed);
  const entry = findPostedEntry(state);
  assert.ok(entry, "expected a posted sample entry");
  const originalVersion = entry.version;

  const result = request(state, "PUT", `/api/entries/${entry.id}`, {
    ...editablePayload(entry),
    memo: "Edited in the demo",
  });

  assert.equal(result.status, 200);
  assert.equal(result.payload.entry.status, "POSTED");
  assert.equal(result.payload.entry.memo, "Edited in the demo");
  assert.equal(result.payload.entry.version, originalVersion + 1);

  const saved = bootstrap(state).entries.find((candidate) => candidate.id === entry.id);
  assert.equal(saved.memo, "Edited in the demo");
  assert.equal(saved.status, "POSTED");
});

test("the demo still rejects an unbalanced posted edit", () => {
  const state = createDemoState(seed);
  const entry = findPostedEntry(state);
  assert.ok(entry, "expected a posted sample entry");

  const payload = editablePayload(entry);
  const debitIndex = payload.lines.findIndex((line) => line.debitCents > 0);
  payload.lines[debitIndex] = {
    ...payload.lines[debitIndex],
    debitCents: payload.lines[debitIndex].debitCents + 1,
  };

  const result = request(state, "PUT", `/api/entries/${entry.id}`, payload);

  assert.equal(result.status, 422);
  assert.ok(
    result.payload.error.details.some((detail) =>
      /Total debits must equal total credits/i.test(detail.message),
    ),
  );
});
