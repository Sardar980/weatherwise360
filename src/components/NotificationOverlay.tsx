"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Bell, CheckCircle2, CloudLightning, Info, ShieldAlert, X } from "lucide-react";

export type AlertSeverity = "critical" | "warning" | "advisory" | "info";

export type WeatherNotificationItem = {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  timestamp: string;
};

type NotificationOverlayProps = {
  alerts: WeatherNotificationItem[];
  cityLabel: string;
  notificationsEnabled: boolean;
};

const SEVERITY_ORDER: Record<AlertSeverity, number> = {
  critical: 0,
  warning: 1,
  advisory: 2,
  info: 3,
};

const SEVERITY_STYLES: Record<
  AlertSeverity,
  { badge: string; card: string; label: string; icon: typeof ShieldAlert }
> = {
  critical: {
    badge: "bg-red-500/25 text-red-200 border-red-400/40",
    card: "border-red-400/30 bg-red-500/10",
    label: "Critical",
    icon: CloudLightning,
  },
  warning: {
    badge: "bg-amber-500/25 text-amber-200 border-amber-400/40",
    card: "border-amber-400/30 bg-amber-500/10",
    label: "Warning",
    icon: AlertTriangle,
  },
  advisory: {
    badge: "bg-sky-500/25 text-sky-200 border-sky-400/40",
    card: "border-sky-400/30 bg-sky-500/10",
    label: "Advisory",
    icon: ShieldAlert,
  },
  info: {
    badge: "bg-slate-500/25 text-slate-200 border-slate-400/40",
    card: "border-white/10 bg-white/[0.04]",
    label: "Info",
    icon: Info,
  },
};

type PanelPosition = {
  isMobile: boolean;
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export default function NotificationOverlay({
  alerts,
  cityLabel,
  notificationsEnabled,
}: NotificationOverlayProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<PanelPosition | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const orderedAlerts = [...alerts].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );

  const computePosition = useCallback(() => {
    if (typeof window === "undefined") return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;

    if (vw < 640) {
      setPos({
        isMobile: true,
        top: Math.max(16, margin),
        left: margin,
        width: vw - margin * 2,
        maxHeight: vh - margin * 2 - 16,
      });
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();
    const width = Math.min(390, vw - margin * 2);
    const top = rect ? Math.min(rect.bottom + 10, vh - 220) : 72;
    let left = rect ? rect.right - width : vw - width - margin;
    if (left < margin) left = margin;
    if (left + width > vw - margin) left = vw - width - margin;

    setPos({
      isMobile: false,
      top: Math.max(margin, top),
      left,
      width,
      maxHeight: Math.max(220, vh - top - margin),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(computePosition);
    const onResizeOrScroll = () => computePosition();
    window.addEventListener("resize", onResizeOrScroll, { passive: true });
    window.addEventListener("scroll", onResizeOrScroll, { passive: true, capture: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) computePosition();
            return next;
          });
        }}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.05] text-slate-200 transition hover:bg-white/10"
        aria-label={`Weather notifications (${orderedAlerts.length} active)`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="ww-notifications-panel"
      >
        <Bell size={17} />
        {orderedAlerts.length > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow">
            {orderedAlerts.length}
          </span>
        )}
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {pos.isMobile && (
              <div
                aria-hidden="true"
                onClick={() => setOpen(false)}
                style={{ zIndex: 9590 }}
                className="fixed inset-0 bg-black/65 backdrop-blur-xs"
              />
            )}

            <div
              ref={panelRef}
              id="ww-notifications-panel"
              role="dialog"
              aria-modal={pos.isMobile}
              aria-label="Weather notifications"
              style={{
                position: "fixed",
                top: `${pos.top}px`,
                left: `${pos.left}px`,
                width: `${pos.width}px`,
                maxHeight: `${pos.maxHeight}px`,
                zIndex: 9600,
              }}
              className="flex flex-col overflow-hidden rounded-2xl border border-sky-300/35 bg-[#0a1629]/98 text-slate-100 shadow-[0_24px_75px_rgba(0,0,0,0.88)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Bell size={16} className="shrink-0 text-sky-300" />
                    <h3 className="truncate text-sm font-bold text-white">Weather Notifications</h3>
                    <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                      {orderedAlerts.length}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    Active advisories for {cityLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  aria-label="Close notifications"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[.05] text-slate-300 hover:bg-white/15 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-4">
                {!notificationsEnabled ? (
                  <div className="rounded-xl border border-white/10 bg-white/[.04] p-3.5 text-xs leading-5 text-slate-300">
                    Weather alert notifications are currently paused in{" "}
                    <a href="/settings" className="font-semibold text-sky-300 underline">
                      Personal Settings
                    </a>
                    .
                  </div>
                ) : orderedAlerts.length > 0 ? (
                  <ol className="space-y-2.5">
                    {orderedAlerts.map((item) => {
                      const style = SEVERITY_STYLES[item.severity];
                      const SeverityIcon = style.icon;
                      return (
                        <li
                          key={item.id}
                          className={`rounded-xl border p-3.5 ${style.card}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <SeverityIcon size={15} className="shrink-0 text-current" />
                              <span className="text-xs font-bold text-white">{item.title}</span>
                            </div>
                            <span
                              className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.badge}`}
                            >
                              {style.label}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-5 text-slate-200">
                            {item.description}
                          </p>
                          <div className="mt-2 text-[10px] text-slate-400">
                            Updated {item.timestamp}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3.5 text-xs leading-5 text-emerald-100">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
                    <div>
                      <p className="font-semibold text-emerald-100">All clear</p>
                      <p className="mt-0.5 text-emerald-200/80">
                        No significant weather alerts detected for {cityLabel}.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 bg-black/20 px-4 py-2.5 text-[10px] leading-4 text-slate-400">
                Informational alerts generated from live forecast thresholds, not official emergency warnings.
              </div>
            </div>
          </>,
          document.body
        )}
    </>
  );
}
