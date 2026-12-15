import { expect, test } from '@playwright/test';
import { generateFlakinessReport } from './utils.js';

test('should report proper top-level properties', async ({}, testInfo) => {
  const starttime = Date.now();
  const { report, log } = await generateFlakinessReport(testInfo, {
    'example.spec.ts': `
      import { test, expect } from '@playwright/test';

      test('should work', async () => {
        expect(1 + 1).toBe(2);
      });
    `,
  }, {
    flakinessProject: 'foo/bar',
  });
  expect(report.category).toBe('playwright');
  expect(report.flakinessProject).toBe('foo/bar');
  expect(report.commitId).not.toBeUndefined();
  expect(report.configPath).toBe('playwright.config.ts');
  expect(report.duration).toBeGreaterThan(0);
  expect(report.startTimestamp).toBeGreaterThanOrEqual(starttime);
  // CPU telemetry
  expect(report.cpuCount).toBeGreaterThan(0);
  expect(report.cpuMax?.length).toBeGreaterThan(0);
  expect(report.cpuAvg?.length).toBeGreaterThan(0);
  // RAM telemetry
  expect(report.ramBytes).toBeGreaterThan(0);
  expect(report.ram?.length).toBeGreaterThan(0);
  // Producer / runtime provenance
  expect(report.generatedBy?.name).toBe('@flakiness/playwright');
  expect(report.generatedBy?.version).toMatch(/^\d+\.\d+\.\d+/);
  expect(report.testRunner?.name).toBe('@playwright/test');
  expect(report.testRunner?.version).toMatch(/^\d+\.\d+\.\d+/);
  expect(report.runtime?.name).toBe('node');
  expect(report.runtime?.version).toMatch(/^\d+\.\d+\.\d+/);

  // A message on how to show flakiness report should be shown
  expect(log.stdout).toContain('flakiness show');
});

test('should take the project from FLAKINESS_PROJECT', async ({}, testInfo) => {
  const { report } = await generateFlakinessReport(testInfo, {
    'example.spec.ts': `
      import { test } from '@playwright/test';
      test('should work', async () => {});
    `,
  }, {}, {}, { FLAKINESS_PROJECT: 'env-org/env-project' });
  expect(report.flakinessProject).toBe('env-org/env-project');
});

test('should prefer the flakinessProject option over FLAKINESS_PROJECT', async ({}, testInfo) => {
  const { report } = await generateFlakinessReport(testInfo, {
    'example.spec.ts': `
      import { test } from '@playwright/test';
      test('should work', async () => {});
    `,
  }, { flakinessProject: 'option-org/option-project' }, {}, { FLAKINESS_PROJECT: 'env-org/env-project' });
  expect(report.flakinessProject).toBe('option-org/option-project');
});

test('should take the commit from FLAKINESS_COMMIT_ID', async ({}, testInfo) => {
  const commitId = '0123456789abcdef0123456789abcdef01234567';
  const { report, log } = await generateFlakinessReport(testInfo, {
    'example.spec.ts': `
      import { test } from '@playwright/test';
      test('should work', async () => {});
    `,
  }, {}, {}, { FLAKINESS_COMMIT_ID: commitId });
  expect(report.commitId).toBe(commitId);
  expect(log.stdout).not.toContain('Git metadata unavailable');
});
