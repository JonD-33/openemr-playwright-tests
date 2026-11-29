/**
 * A clinic-defined fee code used only by these tests. OpenEMR ships with no procedure
 * codes loaded (real CPT codes are licensed), so the suite adds this one itself.
 */
export const TEST_FEE = {
  codeType: 'CPT4 Procedure/Service',
  searchType: 'CPT4',
  code: 'ZZ001',
  description: 'Test office visit',
  price: '125.00',
};
