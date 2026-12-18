import React from 'react';
import {
  Dialog as AriaDialog,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuTrigger as AriaMenuTrigger,
  Modal as AriaModal,
  ModalOverlay as AriaModalOverlay,
  Popover as AriaPopover,
} from 'react-aria-components';
import * as m from 'motion/react-m';

export interface CraftModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ariaLabel: string;
  maxWidthClass?: string;
  className?: string;
  children: React.ReactNode;
}

export const CraftModal: React.FC<CraftModalProps> = ({
  open,
  onOpenChange,
  ariaLabel,
  maxWidthClass = 'max-w-lg',
  className = 'p-5',
  children,
}) => (
  <AriaModalOverlay
    isOpen={open}
    onOpenChange={onOpenChange}
    isDismissable
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--craft-surface-overlay)] backdrop-blur-xs"
  >
    <AriaModal
      className={`w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-lg border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] text-[var(--craft-text-primary)] shadow-2xl outline-none`}
    >
      <AriaDialog aria-label={ariaLabel} className={`outline-none ${className}`}>
        <m.div
          initial={{ opacity: 0, y: 6, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </m.div>
      </AriaDialog>
    </AriaModal>
  </AriaModalOverlay>
);

export interface CraftPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  ariaLabel: string;
  placement?: 'bottom' | 'bottom end' | 'bottom start' | 'top';
  className?: string;
  children: React.ReactNode;
}

export const CraftPopover: React.FC<CraftPopoverProps> = ({
  open,
  onOpenChange,
  triggerRef,
  ariaLabel,
  placement = 'bottom end',
  className = 'w-80 p-3',
  children,
}) => (
  <AriaPopover
    isOpen={open}
    onOpenChange={onOpenChange}
    triggerRef={triggerRef}
    placement={placement}
    offset={6}
    className="z-50 outline-none"
  >
    <AriaDialog
      aria-label={ariaLabel}
      className={`rounded-lg border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] text-[var(--craft-text-primary)] shadow-2xl outline-none ${className}`}
    >
      {children}
    </AriaDialog>
  </AriaPopover>
);

export interface CraftMenuItemSpec {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  disabled?: boolean;
}

export interface CraftMenuProps {
  trigger: React.ReactNode;
  items: CraftMenuItemSpec[];
  onAction: (id: string) => void;
  ariaLabel: string;
}

export const CraftMenu: React.FC<CraftMenuProps> = ({
  trigger,
  items,
  onAction,
  ariaLabel,
}) => (
  <AriaMenuTrigger>
    {trigger}
    <AriaPopover
      placement="bottom end"
      offset={6}
      className="z-50 min-w-[220px] rounded-lg border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] p-1 shadow-2xl outline-none"
    >
      <AriaMenu
        aria-label={ariaLabel}
        onAction={(key) => onAction(String(key))}
        className="outline-none space-y-0.5"
      >
        {items.map((item) => (
          <AriaMenuItem
            key={item.id}
            id={item.id}
            isDisabled={item.disabled}
            textValue={item.label}
            className={({ isFocused }) =>
              `flex items-center gap-2 px-2.5 py-2 rounded text-xs cursor-pointer outline-none transition-colors ${
                item.disabled ? 'opacity-45 cursor-not-allowed' : ''
              } ${
                isFocused
                  ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-text-primary)]'
                  : item.destructive
                  ? 'text-[var(--craft-accent-critical)]'
                  : 'text-[var(--craft-text-secondary)]'
              }`
            }
          >
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <div className="min-w-0 flex-1">
              <div className="font-medium truncate">{item.label}</div>
              {item.description && (
                <div className="text-[10.5px] text-[var(--craft-text-muted)] truncate">
                  {item.description}
                </div>
              )}
            </div>
          </AriaMenuItem>
        ))}
      </AriaMenu>
    </AriaPopover>
  </AriaMenuTrigger>
);
