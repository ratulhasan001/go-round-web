"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpDown, Check, Pencil, Plus, Search, SearchX, Sparkles, Trash2, X } from "lucide-react";
import { Button, Card, Input, Select, cx, useToast } from "./ui";
import { SectionIcon } from "./nav";

export interface Column<T> {
  key: keyof T & string;
  label: string;
  type?: "text" | "number" | "tel" | "toggle" | "custom";
  placeholder?: string;
  width: string; // grid track
  align?: "right";
  /** Labels for a "toggle" column. A missing value counts as on. */
  on?: string;
  off?: string;
  /** Cell content for a "custom" column; `update` merges changes into the row. */
  render?: (row: T, update: (patch: Partial<T>) => void) => React.ReactNode;
}

export interface Filter<T> {
  label: string;
  test: (row: T) => boolean;
}

export interface Sort<T> {
  label: string;
  compare: (a: T, b: T) => number;
}

const ROW_OUT_MS = 280;

// Screen width from which rows are laid out as a table (below it each row is a card).
// Written out in full so Tailwind sees every class.
const LAYOUT = {
  // one line per row from 640px (sm): a phone's "desktop site" mode (about 700-900px wide - it showed two-column cards
  // there) and small laptops get the table; a row too wide for the screen scrolls sideways inside the card (tableMin).
  // Phones held upright (under 640px) keep one card per row.
  wide: {
    head: "sm:grid",
    list: "sm:gap-1.5",
    row: "sm:border-transparent sm:p-1 sm:-mx-1 sm:[grid-template-columns:var(--g)] sm:hover:bg-canvas",
    label: "sm:hidden",
    lead: "sm:grid",
    scroll: "sm:overflow-x-auto",
    inner: "sm:min-w-[var(--table-min)]",
  },
  md: {
    head: "md:grid",
    list: "md:gap-1.5",
    row: "md:border-transparent md:p-1 md:-mx-1 md:[grid-template-columns:var(--g)] md:hover:bg-canvas",
    label: "md:hidden",
    lead: "md:grid",
    scroll: "",
    inner: "",
  },
  xl: {
    head: "xl:grid",
    list: "xl:gap-1.5",
    row: "sm:grid-cols-2 xl:border-transparent xl:p-1 xl:-mx-1 xl:[grid-template-columns:var(--g)] xl:hover:bg-canvas",
    label: "xl:hidden",
    lead: "xl:grid",
    scroll: "",
    inner: "",
  },
  "2xl": {
    head: "2xl:grid",
    list: "2xl:gap-1.5",
    row: "sm:grid-cols-2 lg:grid-cols-3 2xl:border-transparent 2xl:p-1 2xl:-mx-1 2xl:[grid-template-columns:var(--g)] 2xl:hover:bg-canvas",
    label: "2xl:hidden",
    lead: "2xl:grid",
    scroll: "",
    inner: "",
  },
} as const;

/** List used for Products, Customers and Coupons. A row becomes editable via its Edit button; changes save instantly. */
export function ListEditor<T extends { id: string }>({
  title,
  subtitle,
  icon,
  rows,
  columns,
  onChange,
  blank,
  noun,
  lead,
  filters,
  sorts,
  touch,
  actions,
  onAdd,
  rowActions,
  tableFrom = "md",
  tableMin = "0px",
  section,
  switcher,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  rows: T[];
  columns: Column<T>[];
  onChange: (rows: T[]) => void;
  blank: () => T;
  noun: string;
  /** Small visual shown at the start of each row on wide screens (avatar, icon…). */
  lead?: (row: T) => React.ReactNode;
  /** Quick filter tabs shown next to the search box; "All" is added in front. */
  filters?: Filter<T>[];
  /** Sort options; the first one is the default. */
  sorts?: Sort<T>[];
  /** Applied to a row whenever it is edited, e.g. to stamp an updated time. */
  touch?: (row: T) => T;
  /** Extra buttons shown next to "Add", e.g. Import. */
  actions?: React.ReactNode;
  /** Called with a newly added row (e.g. to open a full form for it). */
  onAdd?: (row: T) => void;
  /** Extra buttons shown in each row before Edit, e.g. Share. */
  rowActions?: (row: T) => React.ReactNode;
  /** When rows switch from cards to a table; use "xl" or "2xl" for lists with many columns. */
  tableFrom?: keyof typeof LAYOUT;
  /** "wide" layout: the narrowest the one-line table may get before it scrolls sideways (e.g. "940px"). */
  tableMin?: string;
  /** Section key (see nav.tsx): the header icon then morphs from the home tile. */
  section?: string;
  /** Shown between the header and the list, e.g. the Plants / Accessories switch on Products. */
  switcher?: React.ReactNode;
}) {
  const L = LAYOUT[tableFrom];
  const toast = useToast();
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  // rows currently unlocked for editing
  const [editing, setEditing] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const freshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(rows);
  useEffect(() => {
    latest.current = rows;
  });
  const grid = `${lead ? "40px " : ""}${columns.map((c) => c.width).join(" ")} ${rowActions ? 126 : 84}px`;

  // Sorting is live, except while the cursor is inside a row: then the order is held still so the row
  // being edited never jumps away. As soon as focus leaves the rows, everything glides into place.
  const [sortIdx, setSortIdx] = useState(0);
  const [hold, setHold] = useState<string[] | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  const primary = columns[0]!.key;
  const compare = sorts?.[sortIdx]?.compare;
  const isBlank = (r: T) => !String(r[primary] ?? "").trim();
  // rows still being filled in (no name yet) stay on top
  const sortRows = (list: T[]) => (!compare ? list : [...list].sort((a, b) => Number(isBlank(b)) - Number(isBlank(a)) || compare(a, b)));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const ordered = hold
    ? [...rows.filter((r) => !hold.includes(r.id)), ...hold.map((id) => byId.get(id)!).filter(Boolean)]
    : sortRows(rows);

  const onRowFocus = () => {
    if (!hold) setHold(ordered.map((r) => r.id));
  };
  const onRowBlur = (e: React.FocusEvent) => {
    // moving between rows keeps the hold; leaving the rows releases it
    if (!listRef.current?.contains(e.relatedTarget as Node | null)) setHold(null);
  };

  // FLIP: when rows change position, slide them from where they were to where they are now
  useLayoutEffect(() => {
    const els = listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, number>();
    els.forEach((el) => {
      const id = el.dataset.row!;
      const before = tops.current.get(id);
      if (before !== undefined && !reduce && Math.abs(before - el.offsetTop) > 1)
        el.animate([{ transform: `translateY(${before - el.offsetTop}px)` }, { transform: "none" }], {
          duration: 420,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        });
      next.set(id, el.offsetTop);
    });
    tops.current = next;
  });

  const tabs: Filter<T>[] = filters ? [{ label: "All", test: () => true }, ...filters] : [];
  // each tab is as wide as its own label, so the sliding highlight is measured from the selected one
  // (and that tab is scrolled into view when the row is too long for the card)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pillRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = tabRefs.current[tab];
    const pill = pillRef.current;
    const list = el?.parentElement;
    if (!el || !pill || !list) return;
    const place = () => {
      pill.style.width = `${el.offsetWidth}px`;
      pill.style.transform = `translateX(${el.offsetLeft - 4}px)`;
    };
    place();
    const scroller = list.parentElement;
    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
      const left = el.offsetLeft - 16;
      const right = el.offsetLeft + el.offsetWidth + 16 - scroller.clientWidth;
      if (scroller.scrollLeft > left) scroller.scrollLeft = left;
      else if (scroller.scrollLeft < right) scroller.scrollLeft = right;
    }
    const ro = new ResizeObserver(place); // counts change, fonts load
    ro.observe(list);
    return () => ro.disconnect();
  }, [tab, tabs.length]);
  const needle = q.trim().toLowerCase();
  const visible = ordered.filter(
    (r) =>
      (!tabs[tab] || tabs[tab].test(r)) &&
      (!needle || columns.some((c) => c.type !== "toggle" && String(r[c.key] ?? "").toLowerCase().includes(needle))),
  );

  // what the search looks through, for the placeholder
  const searchable = columns.filter((c) => c.type !== "toggle" && c.type !== "custom").slice(0, 3).map((c) => c.label.toLowerCase());

  // "/" jumps to the search box from anywhere on the page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]");
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || typing) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const patch = (id: string, changes: Partial<T>) =>
    onChange(
      rows.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...changes };
        return touch ? touch(next) : next;
      }),
    );
  const set = (id: string, key: keyof T, v: string | boolean, type?: Column<T>["type"]) =>
    patch(id, { [key]: type === "number" ? (v === "" ? 0 : Number(v)) : v } as Partial<T>);

  const add = () => {
    const row = blank();
    onChange([row, ...rows]);
    setQ("");
    setTab(0);
    setFresh(row.id);
    setEditing((e) => [...e, row.id]);
    clearTimeout(freshTimer.current);
    freshTimer.current = setTimeout(() => setFresh(null), 1400);
    if (onAdd) onAdd(row);
    else setTimeout(() => document.getElementById(`row-${row.id}`)?.querySelector("input")?.focus(), 30);
  };

  const startEdit = (id: string) => {
    setEditing((e) => (e.includes(id) ? e : [...e, id]));
    setTimeout(() => document.getElementById(`row-${id}`)?.querySelector<HTMLElement>("fieldset input, fieldset select, fieldset button")?.focus(), 30);
  };
  const stopEdit = (id: string) => setEditing((e) => e.filter((x) => x !== id));

  const remove = (r: T) => {
    if (confirm !== r.id) {
      setConfirm(r.id);
      setTimeout(() => setConfirm((c) => (c === r.id ? null : c)), 3000);
      return;
    }
    setConfirm(null);
    setLeaving((l) => [...l, r.id]);
    // let the row slide away before it is actually removed
    setTimeout(() => {
      setHold(null); // the focused delete button disappears without a blur event
      onChange(latest.current.filter((x) => x.id !== r.id));
      setLeaving((l) => l.filter((id) => id !== r.id));
      toast(`${noun} removed`);
    }, ROW_OUT_MS);
  };

  return (
    <div className="animate-fade-up">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          {section ? (
            <SectionIcon section={section} className="size-11 rounded-2xl bg-deep text-lime shadow-lg shadow-deep/20" />
          ) : (
            <div className="animate-icon-float grid size-11 shrink-0 place-items-center rounded-2xl bg-deep text-lime shadow-lg shadow-deep/20">{icon}</div>
          )}
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{title}</h1>
            <p className="text-sm text-muted">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <Button variant="primary" onClick={add} className="group">
            <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" /> Add {noun.toLowerCase()}
          </Button>
        </div>
      </div>

      {switcher}

      <Card className="overflow-x-clip">
        {/* search: its own row; the border lights up and flows while it has focus */}
        <div className="border-b border-line p-4 pb-3">
          <div className="search-shell group/search rounded-2xl p-[1.5px] transition-shadow duration-500 focus-within:shadow-[0_10px_30px_-12px_rgb(26_134_174/0.45)]">
            <div className="relative flex h-12 items-center rounded-[calc(1rem-1.5px)] bg-canvas transition-colors duration-300 focus-within:bg-white sm:h-[3.25rem]">
              <Search className="pointer-events-none absolute left-4 size-[18px] text-faint transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-focus-within/search:-rotate-12 group-focus-within/search:scale-115 group-focus-within/search:text-aqua-deep" />
              <input
                ref={searchRef}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && q) {
                    e.preventDefault();
                    setQ("");
                  }
                }}
                aria-label={`Search ${title.toLowerCase()}`}
                placeholder={`Search ${title.toLowerCase()} by ${searchable.join(", ")}…`}
                className="h-full w-full min-w-0 bg-transparent pl-12 pr-32 text-[15px] font-medium text-ink outline-none placeholder:font-normal placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
              />
              <div className="absolute right-2.5 flex items-center gap-2">
                {q ? (
                  <>
                    <span
                      key={visible.length}
                      className={cx(
                        "animate-count-bump rounded-full px-2.5 py-1 text-[12px] font-bold tabular-nums",
                        visible.length ? "bg-aqua-soft text-aqua-deep" : "bg-red-50 text-red-600",
                      )}
                    >
                      {visible.length ? `${visible.length} found` : "No match"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setQ("");
                        searchRef.current?.focus();
                      }}
                      className="animate-search-pop grid size-8 place-items-center rounded-full bg-line/70 text-muted transition hover:rotate-90 hover:bg-deep hover:text-lime active:scale-90"
                      aria-label="Clear search"
                    >
                      <X className="size-4" />
                    </button>
                  </>
                ) : (
                  <kbd className="hidden h-7 min-w-7 place-items-center rounded-lg border border-line bg-white px-2 font-sans text-[12px] font-bold text-muted shadow-[0_1px_0_var(--color-line)] transition-opacity duration-300 group-focus-within/search:opacity-0 sm:inline-grid">
                    /
                  </kbd>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4 pt-3">
          {tabs.length > 0 && (
            // never wider than the card: a row of tabs too long for it scrolls sideways
            <div className="-mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-auto sm:max-w-full sm:px-0 [&::-webkit-scrollbar]:hidden">
              <div role="tablist" aria-label={`Filter ${title.toLowerCase()}`} className="relative flex h-10 w-max min-w-full rounded-xl bg-canvas p-1 sm:min-w-0">
                {/* sliding highlight */}
                <span
                  ref={pillRef}
                  aria-hidden
                  className="absolute inset-y-1 left-1 rounded-lg bg-white shadow-sm shadow-black/10 transition-[transform,width] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                />
                {tabs.map((f, i) => {
                  const n = rows.filter(f.test).length;
                  return (
                    <button
                      key={f.label}
                      ref={(b) => {
                        tabRefs.current[i] = b;
                      }}
                      role="tab"
                      aria-selected={tab === i}
                      onClick={() => setTab(i)}
                      className={cx(
                        "relative z-10 flex flex-1 items-center justify-center gap-1 whitespace-nowrap px-2.5 text-[12px] font-semibold transition-colors sm:flex-none sm:gap-1.5 sm:px-3 sm:text-[13px]",
                        tab === i ? "text-ink" : "text-muted hover:text-ink",
                      )}
                    >
                      {f.label}
                      <span
                        key={n}
                        className={cx(
                          "animate-count-bump rounded-full px-1.5 text-[11px] tabular-nums",
                          tab === i ? "bg-deep text-lime" : "bg-line text-muted",
                        )}
                      >
                        {n}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {/* the sort box and the count stay together: after the tabs when there's room, on a line of their own when not */}
          <div className="flex min-w-[min(100%,20rem)] flex-1 items-center justify-between gap-3">
            {sorts && sorts.length > 1 && (
              <div className="flex shrink-0 items-center gap-2">
                <div className="relative">
                  <ArrowUpDown
                    key={sortIdx}
                    className="animate-sort-flip pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-brand"
                  />
                  <Select
                    aria-label="Sort by"
                    value={sortIdx}
                    onChange={(e) => {
                      setHold(null);
                      setSortIdx(Number(e.target.value));
                    }}
                    className="w-auto cursor-pointer bg-canvas pl-9 font-semibold"
                  >
                    {sorts.map((s, i) => (
                      <option key={s.label} value={i}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            )}
            <span className="ml-auto shrink-0 text-[13px] font-semibold text-muted">
              <span key={rows.length} className="animate-count-bump inline-block tabular-nums text-ink">
                {rows.length}
              </span>{" "}
              saved<span className="hidden sm:inline"> · auto-saves</span>
            </span>
          </div>
        </div>

        <div className={L.scroll}>
        <div className={L.inner} style={{ "--table-min": tableMin } as React.CSSProperties}>
        <div className={cx("hidden gap-2 px-4 pt-3 text-[11.5px] font-semibold uppercase tracking-wide text-muted", L.head)} style={{ gridTemplateColumns: grid }}>
          {lead && <span />}
          {columns.map((c) => (
            <span key={c.key} className={cx(c.align === "right" && "pr-[13px] text-right")}>
              {c.label}
            </span>
          ))}
          <span />
        </div>
        <div ref={listRef} className={cx("relative flex flex-col gap-2 p-4", L.list)}>
          {visible.length === 0 && (
            <div className="animate-fade-up flex flex-col items-center gap-3 py-12 text-center">
              <div className="animate-empty-bob grid size-14 place-items-center rounded-2xl bg-soft text-brand">
                {rows.length === 0 ? <Sparkles className="size-6" /> : <SearchX className="size-6" />}
              </div>
              <div className="text-sm text-muted">
                {rows.length === 0 ? <>Nothing here yet. Click “Add {noun.toLowerCase()}”.</> : <>No {title.toLowerCase()} match this search or filter.</>}
              </div>
            </div>
          )}
          {visible.map((r, i) => {
            const isLeaving = leaving.includes(r.id);
            const isEditing = editing.includes(r.id);
            return (
              <div
                id={`row-${r.id}`}
                key={r.id}
                data-row={r.id}
                onFocus={onRowFocus}
                onBlur={onRowBlur}
                onKeyDown={(e) => {
                  // Enter or Esc finishes editing the row
                  if (!isEditing || (e.key !== "Enter" && e.key !== "Escape") || (e.target as Element).closest("select, button")) return;
                  e.preventDefault();
                  stopEdit(r.id);
                  document.getElementById(`edit-${r.id}`)?.focus();
                }}
                className={cx(
                  "grid gap-2 rounded-xl border border-line p-3 transition-colors",
                  L.row,
                  isLeaving ? "animate-row-out pointer-events-none" : "animate-row-in",
                  fresh === r.id && "animate-row-fresh",
                  isEditing && "ring-2 ring-brand/25",
                )}
                style={{ "--g": grid, animationDelay: isLeaving || fresh === r.id ? undefined : `${Math.min(i, 12) * 35}ms` } as React.CSSProperties}
              >
                {lead && <div className={cx("hidden place-items-center", L.lead)}>{lead(r)}</div>}
                {columns.map((c) => (
                  <fieldset
                    key={c.key}
                    disabled={!isEditing}
                    className={cx(
                      "min-w-0",
                      // locked: show values as plain text instead of fields
                      !isEditing && "[&_button]:cursor-default [&_input]:cursor-default [&_input]:border-transparent [&_input]:bg-transparent [&_select]:cursor-default",
                    )}
                  >
                    <span className={cx("mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted", L.label)}>{c.label}</span>
                    {c.type === "custom" ? (
                      c.render?.(r, (changes) => patch(r.id, changes))
                    ) : c.type === "toggle" ? (
                      <Toggle on={r[c.key] !== false} onLabel={c.on ?? "On"} offLabel={c.off ?? "Off"} onChange={(v) => set(r.id, c.key, v, c.type)} />
                    ) : (
                      <Input
                        type={c.type === "number" ? "number" : "text"}
                        inputMode={c.type === "number" ? "decimal" : c.type === "tel" ? "tel" : undefined}
                        className={cx(c.align === "right" && "text-right font-semibold")}
                        placeholder={c.placeholder}
                        aria-label={c.label}
                        value={c.type === "number" ? ((Number(r[c.key]) || "") as number | string) : String(r[c.key] ?? "")}
                        onChange={(e) => set(r.id, c.key, e.target.value, c.type)}
                      />
                    )}
                  </fieldset>
                ))}
                <div className="flex gap-1 self-end">
                  {rowActions?.(r)}
                  <button
                    id={`edit-${r.id}`}
                    type="button"
                    onClick={() => (isEditing ? stopEdit(r.id) : startEdit(r.id))}
                    className={cx(
                      "grid h-10 flex-1 place-items-center rounded-lg transition",
                      isEditing ? "bg-brand text-white hover:bg-brand/90" : "text-faint hover:bg-soft hover:text-brand",
                    )}
                    aria-label={isEditing ? `Done editing ${noun}` : `Edit ${noun}`}
                    title={isEditing ? "Done" : "Edit"}
                  >
                    {isEditing ? <Check className="size-4" /> : <Pencil className="size-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r)}
                    className={cx(
                      "grid h-10 flex-1 place-items-center rounded-lg text-faint transition hover:bg-red-50 hover:text-red-600",
                      confirm === r.id && "animate-confirm-shake bg-red-600 text-[11px] font-bold text-white hover:bg-red-700 hover:text-white",
                    )}
                    aria-label={`Remove ${noun}`}
                  >
                    {confirm === r.id ? "Sure?" : <Trash2 className="size-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        </div>
        </div>
      </Card>
    </div>
  );
}

/** Pill switch with a springy knob, e.g. In stock / Out of stock. */
function Toggle({ on, onLabel, offLabel, onChange }: { on: boolean; onLabel: string; offLabel: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cx(
        "group flex h-10 w-full items-center gap-2.5 rounded-xl border px-2.5 text-left text-[13px] font-bold transition-colors duration-300 active:scale-[0.97]",
        on ? "border-lime/60 bg-soft text-brand hover:border-lime" : "border-red-200 bg-red-50 text-red-700 hover:border-red-300",
      )}
    >
      <span className={cx("relative h-5 w-9 shrink-0 rounded-full transition-colors duration-300", on ? "bg-lime" : "bg-red-300")}>
        <span
          className={cx(
            "absolute top-0.5 left-0.5 grid size-4 place-items-center rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:scale-x-125",
            on ? "translate-x-4" : "translate-x-0",
          )}
        >
          {on && <span className="absolute size-4 animate-ping rounded-full bg-lime/50" />}
          <span className={cx("size-1.5 rounded-full transition-colors", on ? "bg-brand" : "bg-red-400")} />
        </span>
      </span>
      <span key={String(on)} className="animate-label-swap truncate">
        {on ? onLabel : offLabel}
      </span>
    </button>
  );
}
