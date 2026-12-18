import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';
import * as m from 'motion/react-m';
import { AnimatePresence } from 'motion/react';
import type { InspectorTarget } from '@craft/contract';

const INSPECTOR_WIDE_STORAGE_KEY = 'craft_inspector_expanded';

function readInitialExpanded(): boolean {
  try {
    return localStorage.getItem(INSPECTOR_WIDE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export interface ContextualInspectorDrawerProps {
  target: InspectorTarget | null;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const ContextualInspectorDrawer: React.FC<
  ContextualInspectorDrawerProps
> = ({ target, title, subtitle, onClose, children }) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const [expanded, setExpanded] = useState<boolean>(readInitialExpanded);

  useEffect(() => {
    const isOpen = Boolean(target);
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    } else if (!isOpen && wasOpenRef.current) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        setTimeout(() => prev.focus(), 10);
      }
    }
    wasOpenRef.current = isOpen;
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    const timer = setTimeout(() => closeBtnRef.current?.focus(), 20);
    return () => {
      window.removeEventListener('keydown', handleKey);
      clearTimeout(timer);
    };
  }, [target, onClose]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(INSPECTOR_WIDE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  return (
    <AnimatePresence>
      {target && (
        <>
          {/* Mobile / Tablet Viewport Backdrop (< xl) */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-[var(--craft-surface-overlay)] xl:hidden"
          />

          <m.aside
            role="complementary"
            aria-label={title}
            data-inspector-width={expanded ? 'expanded' : 'standard'}
            initial={{ x: 24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 24, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed inset-y-0 right-0 z-40 w-full ${
              expanded
                ? 'max-w-[var(--craft-inspector-expanded)] xl:w-[var(--craft-inspector-expanded)]'
                : 'max-w-[var(--craft-inspector-width)] xl:w-[var(--craft-inspector-width)]'
            } xl:static xl:z-10 xl:shrink-0 border-l border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] flex flex-col shadow-2xl xl:shadow-none transition-[max-width,width] duration-150`}
          >
            <div className="px-4 py-3 border-b border-[color:var(--craft-border-subtle)] flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[11px] text-[var(--craft-text-secondary)] truncate mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleExpanded}
                  aria-pressed={expanded}
                  aria-label={
                    expanded
                      ? 'Compact inspector width'
                      : 'Expand inspector width'
                  }
                  title={expanded ? 'Standard width (380px)' : 'Expanded width (520px)'}
                  className="hidden sm:inline-flex p-1.5 rounded text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-interactive)] transition-colors"
                >
                  {expanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close contextual inspector"
                  className="p-1.5 rounded text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-interactive)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{children}</div>
          </m.aside>
        </>
      )}
    </AnimatePresence>
  );
};
