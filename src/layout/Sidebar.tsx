import { ChevronDown, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useState } from "react";
import { NavLink, useLocation } from "react-router";
import { IconButton, Logo } from "../components/ui";
import { cn } from "../lib/cn";
import type { NavSection } from "./nav";

type Props = {
  sections: NavSection[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  /** the drawer on small screens */
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

const rowClass = "flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] font-medium transition";

export function Sidebar({ sections, collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }: Props) {
  const { pathname } = useLocation();
  const activeLabel = sections.find((section) => section.items.some((item) => item.to === pathname || pathname.startsWith(`${item.to}/`)))?.label;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  // the drawer always shows full labels
  const narrow = collapsed && !mobileOpen;

  const clickSection = (label: string, isOpen: boolean) => {
    if (narrow) onToggleCollapsed();
    setOpen((current) => ({ ...current, [label]: narrow || !isOpen }));
  };

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-20 bg-black/30 lg:hidden" onClick={onCloseMobile} aria-hidden />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-line bg-surface transition-[width,translate,visibility] duration-200 lg:border-r-0",
          "lg:visible lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "invisible -translate-x-full",
          narrow && "lg:w-16",
        )}
      >
        <div className={cn("flex h-14 shrink-0 items-center px-3", narrow ? "justify-center" : "justify-between")}>
          {!narrow && <Logo />}
          <IconButton label={narrow ? "Expand sidebar" : "Collapse sidebar"} onClick={onToggleCollapsed} className="max-lg:hidden">
            {narrow ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </IconButton>
          <IconButton label="Close menu" onClick={onCloseMobile} className="lg:hidden">
            <X size={17} />
          </IconButton>
        </div>

        <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
          {sections.map(({ label, icon: Icon, items }) => {
            const active = label === activeLabel;
            const isOpen = !narrow && (open[label] ?? active);
            return (
              <div key={label}>
                <button
                  type="button"
                  onClick={() => clickSection(label, isOpen)}
                  aria-expanded={isOpen}
                  aria-label={label}
                  title={narrow ? label : undefined}
                  className={cn(
                    rowClass,
                    narrow && "justify-center px-0",
                    active ? "text-heading" : "text-ink-secondary hover:bg-hover hover:text-ink",
                    active && narrow && "bg-card shadow-card ring-1 ring-line",
                  )}
                >
                  <Icon size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
                  {!narrow && (
                    <>
                      <span className="flex-1 text-left">{label}</span>
                      <ChevronDown size={15} className={cn("transition-transform", isOpen && "rotate-180")} aria-hidden />
                    </>
                  )}
                </button>
                {isOpen && (
                  <ul className="mb-1.5 ml-[15px] mt-0.5 space-y-px border-l border-line-strong pl-2.5">
                    {items.map((item) => (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          end
                          onClick={onCloseMobile}
                          className={({ isActive }) =>
                            cn(
                              rowClass,
                              "h-7 font-normal",
                              isActive ? "bg-card font-medium text-heading shadow-card ring-1 ring-line" : "text-ink-secondary hover:bg-hover hover:text-ink",
                            )
                          }
                        >
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
