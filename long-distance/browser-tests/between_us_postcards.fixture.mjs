// Force the same manual-copy escape hatch that an embedded preview may require.
export async function manualClipboard(page) {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      get() {
        throw new DOMException('Clipboard is blocked in this preview', 'SecurityError');
      },
    }),
  );
}
export async function cardFrom(page, button, field) {
  await button.click();
  await field.waitFor({ state: 'visible' });
  return field.inputValue();
}
export async function phone(newContext) {
  const ctx = await newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    }),
    p = await ctx.newPage();
  await manualClipboard(p);
  return p;
}
