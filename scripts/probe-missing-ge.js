'use strict';
const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');

async function main() {
  const dest = process.env.S4_DESTINATION || process.env.S4_CBO_DESTINATION || 'MY410651_P';
  const root = '/sap/opu/odata/sap/YY1_ZGT_GATE_ENTRY_CDS/YY1_ZGT_GATE_ENTRY';
  const nums = ['GE-2026-000101', 'GE-2026-000102', 'GE-2026-000116'];
  const filter = nums.map((n) => `GateEntryNumber eq '${n}'`).join(' or ');

  const byNumberUrl =
    `${root}?$format=json` +
    `&$filter=${encodeURIComponent(filter)}` +
    `&$select=ID,GateEntryNumber,entryStatus,entryDate,documentStatus,vehicleNumber,partyName` +
    `&$top=20`;

  const openUrl =
    `${root}?$format=json` +
    `&$filter=${encodeURIComponent("entryStatus eq 'CREATED' or entryStatus eq 'PARKED'")}` +
    `&$orderby=${encodeURIComponent('entryDate desc,GateEntryNumber desc')}` +
    `&$select=ID,GateEntryNumber,entryStatus,entryDate,documentStatus,vehicleNumber,partyName` +
    `&$top=2000`;

  const byNumberRes = await executeHttpRequest(
    { destinationName: dest },
    { method: 'GET', url: byNumberUrl, headers: { Accept: 'application/json' } },
    { fetchCsrfToken: false }
  );
  const openRes = await executeHttpRequest(
    { destinationName: dest },
    { method: 'GET', url: openUrl, headers: { Accept: 'application/json' } },
    { fetchCsrfToken: false }
  );

  const extract = (payload) => {
    const data = payload && payload.data ? payload.data : payload;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.d?.results)) return data.d.results;
    if (Array.isArray(data?.value)) return data.value;
    if (data?.d && typeof data.d === 'object') return [data.d];
    return [];
  };

  const mapRow = (r) => ({
    GateEntryNumber: r.GateEntryNumber || r.gateEntryNumber || '',
    entryStatus: r.entryStatus || '',
    documentStatus: r.documentStatus || '',
    entryDate: r.entryDate || '',
    vehicleNumber: r.vehicleNumber || '',
    partyName: r.partyName || '',
    ID: r.ID || ''
  });

  const byNumber = extract(byNumberRes).map(mapRow);
  const openRows = extract(openRes).map(mapRow);
  const openNums = new Set(openRows.map((r) => r.GateEntryNumber));
  const presence = nums.map((n) => {
    const row = byNumber.find((r) => r.GateEntryNumber === n) || null;
    return {
      gateEntryNumber: n,
      existsInCBO: !!row,
      entryStatus: row?.entryStatus || null,
      documentStatus: row?.documentStatus || null,
      entryDate: row?.entryDate || null,
      inOpenTop2000ByEntryDate: openNums.has(n),
      wouldShowInUI2000Page: openNums.has(n) && ['CREATED', 'PARKED'].includes((row?.entryStatus || '').toUpperCase())
    };
  });

  console.log(JSON.stringify({
    dest,
    openTopCount: openRows.length,
    openTopSample: openRows.slice(0, 8),
    presence,
    byNumber
  }, null, 2));
}

main().catch((e) => {
  console.error('PROBE_FAIL', e && e.message ? e.message : e);
  if (e && e.response && e.response.data) {
    console.error(JSON.stringify(e.response.data));
  }
  process.exit(2);
});
