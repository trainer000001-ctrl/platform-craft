import '@testing-library/jest-dom/vitest';
import * as matchers from 'vitest-axe/matchers';
import { expect } from 'vitest';

declare module 'vitest' {
  interface Assertion<R, T> {
    toHaveNoViolations(): R;
  }
}

expect.extend(matchers);

if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }

  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      private callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        this.callback(
          [
            {
              target,
              contentRect: {
                width: 1024,
                height: 520,
                top: 0,
                left: 0,
                right: 1024,
                bottom: 520,
                x: 0,
                y: 0,
                toJSON: () => ({}),
              },
              borderBoxSize: [{ inlineSize: 1024, blockSize: 520 }],
              contentBoxSize: [{ inlineSize: 1024, blockSize: 520 }],
              devicePixelContentBoxSize: [{ inlineSize: 1024, blockSize: 520 }],
            } as unknown as ResizeObserverEntry,
          ],
          this,
        );
      }
      unobserve() {}
      disconnect() {}
    };
  }

  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {};
  }

  const origGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function () {
    const rect = origGetBoundingClientRect.call(this);
    if (rect.width === 0 && rect.height === 0) {
      return {
        x: 0,
        y: 0,
        width: 1024,
        height: 520,
        top: 0,
        left: 0,
        right: 1024,
        bottom: 520,
        toJSON: () => ({}),
      } as DOMRect;
    }
    return rect;
  };

  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get() {
      return 520;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() {
      return 1024;
    },
  });
}
