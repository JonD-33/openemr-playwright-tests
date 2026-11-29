import type { Page } from '@playwright/test';

/**
 * OpenEMR shows popups inside a Bootstrap modal that fades in. Buttons inside it can
 * be clicked before the fade ends, and then Bootstrap ignores the request to close it
 * (see FND-002 in docs/TEST_RESULTS.md). Wait until the newest modal is fully open.
 */
export async function waitForDialogToFinishOpening(page: Page) {
  await page.waitForFunction(() => {
    type Modal = { _isTransitioning?: boolean; _isShown?: boolean };
    const $ = (window as unknown as { $: (s: string) => { last: () => { data: (k: string) => Modal | undefined } } }).$;
    const modal = $('.dialogModal').last().data('bs.modal');
    return !!modal && modal._isShown === true && modal._isTransitioning === false;
  });
}
