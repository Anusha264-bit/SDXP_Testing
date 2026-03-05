/**
 * Reusable helpers for slow-loading SPAs.
 * No hard-coded sleeps; uses network idle, loaders, and stable content.
 * @module tests/helpers/spa-wait
 */

/**
 * Wait until no network requests have been in flight for a period.
 * Resets the idle timer whenever a request starts.
 * @param {import('@playwright/test').Page} page
 * @param {Object} options
 * @param {number} [options.idleTimeMs=500] - How long (ms) with zero pending requests to consider "idle"
 * @param {number} [options.timeout=30000] - Max time to wait
 */
export async function waitForNetworkIdle(page, { idleTimeMs = 500, timeout = 30_000 } = {}) {
  timeout = Math.max(2_000, timeout);
  let pending = 0;
  let resolveIdle;
  let idleTimer;
  const idlePromise = new Promise((resolve) => {
    resolveIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (pending === 0) resolve();
      }, idleTimeMs);
    };
  });

  const onRequest = () => {
    pending++;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const onResponse = () => {
    pending--;
    if (pending <= 0) {
      pending = 0;
      resolveIdle();
    }
  };

  page.on('request', onRequest);
  page.on('response', onResponse);

  // If already idle, start the timer
  if (pending === 0) resolveIdle();

  try {
    await Promise.race([
      idlePromise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`waitForNetworkIdle timed out after ${timeout}ms`)), timeout)
      ),
    ]);
  } finally {
    page.removeListener('request', onRequest);
    page.removeListener('response', onResponse);
    if (idleTimer) clearTimeout(idleTimer);
  }
}

/**
 * Common loader/spinner selectors. Extend per app if needed.
 * Wait until none of these are visible.
 */
const DEFAULT_LOADER_SELECTORS = [
  '[aria-busy="true"]',
  '.loading',
  '.spinner',
  '.loader',
  '[class*="loading"]',
  '[class*="spinner"]',
  '.fa-spinner',
  '.glyphicon-refresh',
];

/**
 * Wait until all matching loader elements are hidden (or absent).
 * @param {import('@playwright/test').Page} page
 * @param {Object} options
 * @param {string[]} [options.loaderSelectors] - Selectors for loading indicators (default: common ones)
 * @param {number} [options.timeout=30000]
 */
export async function waitForLoadersGone(page, { loaderSelectors = DEFAULT_LOADER_SELECTORS, timeout = 30_000 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    let anyVisible = false;
    for (const sel of loaderSelectors) {
      const el = page.locator(sel).first();
      try {
        if (await el.isVisible({ timeout: 500 })) {
          anyVisible = true;
          break;
        }
      } catch {
        // Element not found or not visible - OK
      }
    }
    if (!anyVisible) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`waitForLoadersGone: loaders still visible after ${timeout}ms`);
}

/**
 * Wait for a locator to be visible, then optionally wait for network idle
 * so that content loaded via API has finished (reduces flakiness for "element appears then data fills in").
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} locator
 * @param {Object} options
 * @param {boolean} [options.thenNetworkIdle=true] - After visible, wait for network idle
 * @param {number} [options.idleTimeMs=500]
 * @param {number} [options.timeout=60000]
 */
export async function waitForStableContent(page, locator, { thenNetworkIdle = true, idleTimeMs = 500, timeout = 60_000 } = {}) {
  await locator.waitFor({ state: 'visible', timeout });
  if (thenNetworkIdle) {
    await waitForNetworkIdle(page, { idleTimeMs, timeout: Math.min(15_000, timeout) });
  }
}

/**
 * After an SPA navigation (e.g. menu or breadcrumb click), wait for the page to be ready:
 * optional URL pattern, then network idle, then optional loader gone, then ensure container/heading visible.
 * Use this instead of a bare toBeVisible() right after click.
 * @param {import('@playwright/test').Page} page
 * @param {Object} options
 * @param {RegExp|string} [options.urlPattern] - If set, wait for URL to match (optional for SPAs that don't change URL)
 * @param {number} [options.idleTimeMs=500]
 * @param {string[]} [options.loaderSelectors] - If set, wait for these loaders to be gone
 * @param {import('@playwright/test').Locator} [options.contentLocator] - Final locator that must be visible (e.g. heading or #pageContainer)
 * @param {number} [options.timeout=60000]
 */
export async function waitForSPAPageReady(page, {
  urlPattern,
  idleTimeMs = 500,
  loaderSelectors,
  contentLocator,
  timeout = 60_000,
} = {}) {
  const start = Date.now();
  const remaining = () => Math.max(0, timeout - (Date.now() - start));

  if (urlPattern) {
    const re = typeof urlPattern === 'string' ? new RegExp(urlPattern) : urlPattern;
    await page.waitForURL(re, { timeout: remaining() }).catch(() => {});
  }

  const minIdleTimeout = 5_000;
  await waitForNetworkIdle(page, { idleTimeMs, timeout: Math.max(minIdleTimeout, remaining()) });

  if (loaderSelectors && loaderSelectors.length > 0) {
    await waitForLoadersGone(page, { loaderSelectors, timeout: Math.min(15_000, remaining()) }).catch(() => {});
  }

  if (contentLocator) {
    await contentLocator.waitFor({ state: 'visible', timeout: remaining() });
  }
}
