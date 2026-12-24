// jsdom has no layout: these give the virtualizer the sizes it reads. Call in
// beforeEach (the test configuration restores spies between tests).
import { fireEvent } from '@testing-library/react';
import { vi } from 'vitest';

export const VIEWPORT_HEIGHT = 600;
export const ROW_HEIGHT = 58;

export function mockLayout() {
  const isViewport = (element: Element) => element.hasAttribute('data-table-scroll');
  // The virtualizer sizes the container by its client box and rows by their offset box.
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return isViewport(this) ? VIEWPORT_HEIGHT : 0;
  });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    if (isViewport(this)) return VIEWPORT_HEIGHT;
    return this.tagName === 'TR' ? ROW_HEIGHT : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1200);
}

export function scrollTableTo(container: HTMLElement, top: number) {
  Object.defineProperty(container, 'scrollTop', { configurable: true, writable: true, value: top });
  fireEvent.scroll(container);
}
