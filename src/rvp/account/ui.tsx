"use client";
// Small pieces every account screen shares (Designer's spec design/specs/rvp-accounts.md, "Rules for all four screens";
// moved to rvp.squared.pro by docs/adr/0007): inline errors with an icon and words, and a busy button that keeps its width.
import type { ReactNode, RefObject } from "react";

export type S = Record<string, string>;
const ALERT = "M12 2 1 21h22zm1 15h-2v-2h2zm0-4h-2v-4h2z";
export const CHECK = "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z";

export const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d={d} /></svg>
);

/** An inline error: icon plus words, announced (role="alert"). Rendered empty-and-hidden so ids stay stable. */
export function ErrorLine({ id, text }: { id: string; text: string }) {
  return (
    <p className="ds-supporting error acct-err" id={id} role="alert" hidden={!text}>
      {text ? <><Icon d={ALERT} /> <span>{text}</span></> : null}
    </p>
  );
}

/** A filled (or other) button that shows a spinner while busy. Never disabled: a second press is ignored by the caller. */
export function BusyButton({ busy, children, className = "ds-btn", type = "submit", onClick, btnRef }: {
  busy: boolean; children: ReactNode; className?: string; type?: "submit" | "button"; onClick?: () => void; btnRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <button ref={btnRef} type={type} className={`${className} acct-busy-btn`} aria-busy={busy || undefined} onClick={onClick}>
      <svg className="acct-spin" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" data-on={busy ? "1" : undefined}>
        <path fill="currentColor" d="M12 4a8 8 0 0 1 8 8h-2a6 6 0 0 0-6-6z" />
      </svg>
      <span>{children}</span>
    </button>
  );
}
