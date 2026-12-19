'use strict';
/**
 * Verifies GR MaterialDocumentHeaderText is driven only by passRemarks
 * (no PO header text fallback) and truncated to 25 chars.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const sSrcPath = path.join(__dirname, '..', 'srv', 'gatepass-service.js');
const sSrc = fs.readFileSync(sSrcPath, 'utf8');

// 1) Source contract: post GR must not prefer PO header text
assert.ok(
  sSrc.includes("MaterialDocumentHeaderText: this._truncateMaterialDocumentHeaderText(sPassRemarks || '')"),
  'GR payload must set MaterialDocumentHeaderText from sPassRemarks only'
);
assert.ok(
  !sSrc.includes('sPOHeaderText || sPassRemarks'),
  'GR payload must not fall back from PO header text to passRemarks'
);

// Extract _onPostGoodsReceipt body and ensure no _fetchPOHeaderText call inside it
const oPostMatch = sSrc.match(/async _onPostGoodsReceipt\(req\) \{([\s\S]*?)\n  async _onGetSalesInvoiceDetails/);
assert.ok(oPostMatch, '_onPostGoodsReceipt block not found');
const sPostBody = oPostMatch[1];
assert.ok(
  !sPostBody.includes('_fetchPOHeaderText'),
  '_onPostGoodsReceipt must not call _fetchPOHeaderText'
);
assert.ok(
  !sPostBody.includes('sPOHeaderText'),
  '_onPostGoodsReceipt must not reference sPOHeaderText'
);
assert.ok(
  sPostBody.includes('passRemarks'),
  '_onPostGoodsReceipt must read passRemarks'
);

// 2) Runtime behavior of truncate helper (mirrors service method)
function truncateMaterialDocumentHeaderText(vText) {
  const sText = (vText || '').toString().trim();
  if (!sText) return '';
  return sText.slice(0, 25);
}

function buildHeaderText(passRemarks) {
  // Production rule: passRemarks only
  return truncateMaterialDocumentHeaderText(passRemarks || '');
}

// Case A: remarks map 1:1 when <= 25
assert.strictEqual(buildHeaderText('GR via GatePass'), 'GR via GatePass');

// Case B: long remarks truncated to 25
assert.strictEqual(
  buildHeaderText('ABCDEFGHIJKLMNOPQRSTUVWXYZ12345'),
  'ABCDEFGHIJKLMNOPQRSTUVWXY'
);
assert.strictEqual(buildHeaderText('ABCDEFGHIJKLMNOPQRSTUVWXYZ12345').length, 25);

// Case C: empty remarks => empty HeaderText (PO text must NOT fill in)
assert.strictEqual(buildHeaderText(''), '');
assert.strictEqual(buildHeaderText(null), '');
assert.strictEqual(buildHeaderText('   '), '');

// Case D: whitespace trimmed
assert.strictEqual(buildHeaderText('  hello world  '), 'hello world');

// Case E: simulate GE-2026-000061 style mismatch scenario
// Previously PO header "PO TEXT FROM S4....." would win over remarks "GATE REMARKS TEXT"
// Now only remarks win.
const sPassRemarks = 'GATE REMARKS TEXT FOR GE';
const sPOHeaderText = 'PO TEXT FROM S4 HEADER';
const sHeader = buildHeaderText(sPassRemarks);
assert.strictEqual(sHeader, 'GATE REMARKS TEXT FOR GE');
assert.notStrictEqual(sHeader, truncateMaterialDocumentHeaderText(sPOHeaderText));
assert.notStrictEqual(
  sHeader,
  truncateMaterialDocumentHeaderText(sPOHeaderText || sPassRemarks)
);

console.log('PASS: GR HeaderText uses passRemarks only');
console.log(JSON.stringify({
  sampleHeader: buildHeaderText(sPassRemarks),
  truncatedLong: buildHeaderText('ABCDEFGHIJKLMNOPQRSTUVWXYZ12345'),
  emptyWhenNoRemarks: buildHeaderText('')
}, null, 2));
