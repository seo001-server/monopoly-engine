import type { ReactNode } from "react";

import "./HudDrawer.css";

export interface HudDrawerProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function HudDrawer({
  title,
  open,
  onClose,
  children,
}: HudDrawerProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="hud-drawer-layer">
      <button
        type="button"
        className="hud-drawer-layer__backdrop"
        aria-label="关闭面板"
        onClick={onClose}
      />
      <div
        className="hud-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="hud-drawer__header">
          <h2 className="hud-drawer__title">{title}</h2>
          <button
            type="button"
            className="hud-drawer__close btn-secondary"
            onClick={onClose}
            aria-label="关闭"
          >
            ✕
          </button>
        </header>
        <div className="hud-drawer__body">{children}</div>
      </div>
    </div>
  );
}
