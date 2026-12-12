import { MessagesSquare, Percent, ShoppingBag } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Alert, Input, StatCard } from "../../components/ui";
import { cn } from "../../lib/cn";
import { errorMessage } from "../../services/errorMessage";
import { useGetConversationStatsQuery } from "./conversationsApi";

type Range = "today" | "week" | "month" | "last_month" | "year" | "custom";

const shortcuts: { value: Range; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
];

// the week starts on Saturday, as on Bangladeshi calendars
const WEEK_STARTS = 6;

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDay = (value: string, plusDays = 0) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d + plusDays);
};

/** [from, to) in the browser's time zone: midnight here, not in UTC. */
export function bounds(range: Exclude<Range, "custom">, now = new Date()): [Date, Date] {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (range) {
    case "today":
      return [new Date(y, m, d), new Date(y, m, d + 1)];
    case "week": {
      const start = d - ((now.getDay() - WEEK_STARTS + 7) % 7);
      return [new Date(y, m, start), new Date(y, m, start + 7)];
    }
    case "month":
      return [new Date(y, m, 1), new Date(y, m + 1, 1)];
    case "last_month":
      return [new Date(y, m - 1, 1), new Date(y, m, 1)];
    case "year":
      return [new Date(y, 0, 1), new Date(y + 1, 0, 1)];
  }
}

type Period = { date_from: string; date_to: string };

/** chats: show the AI chat cards (needs conversation.view). children: more cards for the same period. */
export function Scorecard({ chats = true, children }: { chats?: boolean; children?: (period: Period) => ReactNode }) {
  const [range, setRange] = useState<Range>("today");
  const today = ymd(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);

  const customValid = from && to && from <= to;
  // the custom range includes its last day
  const [start, end] = range === "custom" ? [parseDay(from), parseDay(to, 1)] : bounds(range);
  const period = { date_from: start.toISOString(), date_to: end.toISOString() };
  const valid = range !== "custom" || Boolean(customValid);
  const stats = useGetConversationStatsQuery(period, { skip: !valid || !chats });
  const data = stats.data;
  const rate = data && data.conversations ? Math.round((data.converted / data.conversations) * 1000) / 10 : 0;
  const show = (n: number | undefined) => (stats.isFetching || n === undefined ? "…" : n.toLocaleString());

  return (
    <section aria-label="Scorecard" className="space-y-3">
      <div className="flex flex-col gap-3 border-b border-line md:flex-row md:items-end md:justify-between">
        <nav aria-label="Date range" className="-mb-px flex gap-1 overflow-x-auto">
          {shortcuts.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={range === s.value}
              onClick={() => setRange(s.value)}
              className={cn(
                "whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[13px] font-medium transition",
                range === s.value ? "border-accent text-heading" : "border-transparent text-ink-secondary hover:text-ink",
              )}
            >
              {s.label}
            </button>
          ))}
        </nav>
        {range === "custom" && (
          <div className="flex items-end gap-2 pb-2">
            <Input label="From" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            <Input label="To" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </div>
        )}
      </div>

      {range === "custom" && !customValid && <Alert tone="warning">Pick a start date on or before the end date.</Alert>}
      {stats.error && <Alert tone="danger">{errorMessage(stats.error)}</Alert>}

      {valid && children?.(period)}

      {chats && (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Conversations"
            value={show(data?.conversations)}
            icon={<MessagesSquare size={16} />}
            hint="Chats with a message in this period"
          />
          <StatCard
            label="Order conversions"
            value={show(data?.converted)}
            icon={<ShoppingBag size={16} />}
            hint={data && data.orders !== data.converted ? `${data.orders} orders placed by the AI` : "Chats where the AI placed an order"}
          />
          <StatCard
            label="Conversion rate"
            value={stats.isFetching || !data ? "…" : `${rate}%`}
            icon={<Percent size={16} />}
            hint="Order conversions ÷ conversations"
          />
        </div>
      )}
    </section>
  );
}
