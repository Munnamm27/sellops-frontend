import { ArrowLeft, MessagesSquare, Mic, Search, Trash2 } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { Alert, Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Input, Spinner } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import {
  useDeleteConversationMutation,
  useGetConversationsQuery,
  useGetMessagesQuery,
  type ChatMessage,
  type Conversation,
  type Usage,
} from "../features/conversations/conversationsApi";
import { Scorecard } from "../features/conversations/Scorecard";
import { cn } from "../lib/cn";
import { errorMessage } from "../services/errorMessage";

const PAGE = 50;
// new messages show up without a reload
const REFRESH_MS = 15_000;

// the Facebook name is who is chatting; the order's name may be someone else (a gift)
const knownName = (c: Conversation) => c.profile_name || c.customer_name;
const customerName = (c: Conversation) => knownName(c) || `Customer …${c.sender_id.slice(-4)}`;

const Ordered = () => (
  <Badge tone="success" dot>
    Ordered
  </Badge>
);
const tokens = (n: number) => n.toLocaleString();
// shortcut: one fixed rate, set at build time; the backend stores USD, as the AI provider bills it
const USD_TO_BDT = Number(import.meta.env.VITE_USD_TO_BDT ?? 124);
// one AI reply costs a fraction of a poisha: keep 4 decimals below one poisha
const bdt = (usd: string) => {
  const n = Number(usd) * USD_TO_BDT;
  return `৳${n.toFixed(n > 0 && n < 0.01 ? 4 : 2)}`;
};
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** "Now", "3:45 PM" today, else the date, like the Messenger chat list. */
function since(iso: string) {
  const at = new Date(iso);
  if (Date.now() - at.getTime() < 60_000) return "Now";
  if (at.toDateString() === new Date().toDateString()) return time(iso);
  return at.toLocaleDateString([], { day: "numeric", month: "short" });
}

function UsageLine({ usage, className }: { usage: Usage; className?: string }) {
  return (
    <p className={cn("text-[11px] tabular-nums text-ink-secondary", className)}>
      {tokens(usage.input_tokens)} in · {tokens(usage.output_tokens)} out · {bdt(usage.cost)}
    </p>
  );
}

function ConversationRow({ conversation, active, onOpen }: { conversation: Conversation; active: boolean; onOpen: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={active || undefined}
        className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-hover", active && "bg-hover")}
      >
        <Avatar name={knownName(conversation) || "Customer"} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[13px] font-medium text-heading">{customerName(conversation)}</span>
              {conversation.has_order && <Ordered />}
            </span>
            <span className="shrink-0 text-[11px] text-ink-secondary">{since(conversation.last_message_at)}</span>
          </span>
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-xs text-ink-secondary">{conversation.last_message ?? "…"}</span>
            <span className="shrink-0 text-[11px] tabular-nums text-ink-secondary">{bdt(conversation.cost)}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const bot = message.role === "bot";
  const used = message.input_tokens > 0 || message.output_tokens > 0;
  // every refresh signs a new photo link; keep the first so the photo is not downloaded again
  const [photo] = useState(message.image_url);
  return (
    // the page's side of the chat is on the right, as in the page inbox on Messenger
    <div className={cn("flex", bot ? "justify-end" : "justify-start")}>
      <div className={cn("flex max-w-[75%] flex-col", bot ? "items-end" : "items-start")}>
        {photo && (
          <a href={photo} target="_blank" rel="noreferrer" className="mb-1">
            <img src={photo} alt={bot ? "Product photo" : "Photo from the customer"} className="h-48 w-auto rounded-2xl border border-line" />
          </a>
        )}
        {message.text && (
          <div
            title={time(message.created_at)}
            className={cn(
              "whitespace-pre-wrap wrap-anywhere rounded-2xl px-3 py-2 text-[13px] leading-relaxed",
              bot ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-hover text-ink",
            )}
          >
            {message.text}
          </div>
        )}
        <div className={cn("mt-1 flex flex-wrap items-center gap-1.5", bot && "justify-end")}>
          <span className="text-[11px] text-ink-secondary">{time(message.created_at)}</span>
          {message.voice && (
            <Badge>
              <Mic size={11} aria-hidden /> voice
            </Badge>
          )}
          {!bot && message.intent && <Badge tone="info">{message.intent}</Badge>}
          {message.order_uuid && (
            <Link to={`/orders/${message.order_uuid}`} className="rounded-md focus-visible:outline-2">
              <Badge tone="success" dot>
                Order placed
              </Badge>
            </Link>
          )}
        </div>
        {used && <UsageLine usage={message} className={bot ? "text-right" : undefined} />}
      </div>
    </div>
  );
}

function Thread({ conversation, onBack, onDelete }: { conversation: Conversation; onBack: () => void; onDelete?: () => void }) {
  const [limit, setLimit] = useState(PAGE);
  const messages = useGetMessagesQuery({ uuid: conversation.uuid, limit }, { pollingInterval: REFRESH_MS });
  const log = useRef<HTMLDivElement>(null);
  const chat = [...(messages.data?.items ?? [])].reverse();
  const newest = chat.at(-1)?.uuid;

  // jump to the end when a chat opens or a new message arrives, not when older ones load
  useEffect(() => {
    // scroll the message list only; scrollIntoView would also scroll the page past the scorecard
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [conversation.uuid, newest]);

  return (
    <section aria-label={`Chat with ${customerName(conversation)}`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button type="button" onClick={onBack} aria-label="Back to chats" className="rounded-lg p-1 text-ink-secondary hover:bg-hover md:hidden">
          <ArrowLeft size={18} />
        </button>
        <Avatar name={knownName(conversation) || "Customer"} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate text-[13px] font-semibold text-heading">
            {customerName(conversation)}
            {conversation.has_order && <Ordered />}
            {conversation.channel === "playground" && <Badge>Test chat</Badge>}
          </p>
          <p className="truncate text-xs text-ink-secondary">
            {" "}
            {[
              conversation.profile_name && conversation.customer_name !== conversation.profile_name && conversation.customer_name,
              conversation.customer_phone,
              conversation.page.name,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-ink-secondary">AI cost</p>
          <p className="text-[13px] font-semibold tabular-nums text-heading">{bdt(conversation.cost)}</p>
          <p className="hidden text-[11px] tabular-nums text-ink-secondary sm:block">
            {tokens(conversation.input_tokens)} in · {tokens(conversation.output_tokens)} out
          </p>
        </div>
        {onDelete && (
          <IconButton label="Delete chat history" tone="danger" onClick={onDelete}>
            <Trash2 size={16} />
          </IconButton>
        )}
      </header>

      <div ref={log} role="log" aria-label="Messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.error && <Alert tone="danger">{errorMessage(messages.error)}</Alert>}
        {messages.isLoading && <Spinner />}
        {messages.data && messages.data.meta.totalPages > 1 && (
          <div className="text-center">
            <Button variant="outline" size="sm" loading={messages.isFetching} onClick={() => setLimit((n) => n + PAGE)}>
              Load older messages
            </Button>
          </div>
        )}
        {chat.map((message, i) => (
          <Fragment key={message.uuid}>
            {day(message.created_at) !== day(chat[i - 1]?.created_at ?? "") && (
              <p className="pt-2 text-center text-[11px] font-medium text-ink-secondary">{day(message.created_at)}</p>
            )}
            <Bubble message={message} />
          </Fragment>
        ))}
      </div>
    </section>
  );
}

export function ConversationsPage() {
  const me = useOutletContext<Me>();
  const allowed = me.permissions.includes("conversation.view");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState<Conversation | null>(null);
  const [failure, setFailure] = useState("");
  const [remove, removing] = useDeleteConversationMutation();
  const list = useGetConversationsQuery({ limit: 100, ...(search && { search }) }, { skip: !allowed, pollingInterval: REFRESH_MS });
  // the list refreshes; show the open chat's latest totals
  const current = (open && list.data?.items.find((c) => c.uuid === open.uuid)) || open;

  if (!allowed) return <Alert tone="warning">You do not have permission to read conversations.</Alert>;

  return (
    <div className="space-y-5">
      <PageHeader title="Conversations" description="Every chat the AI agent has had with your customers, with what each reply cost." />
      <Scorecard />
      {list.error && <Alert tone="danger">{errorMessage(list.error)}</Alert>}
      {failure && <Alert tone="danger">{failure}</Alert>}

      <Card className="flex h-[calc(100dvh-13rem)] min-h-[28rem] overflow-hidden !p-0">
        <aside aria-label="Chats" className={cn("flex w-full min-w-0 flex-col border-line md:w-80 md:border-r", current && "hidden md:flex")}>
          <form
            role="search"
            className="border-b border-line p-3"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(String(new FormData(event.currentTarget).get("search")).trim());
            }}
          >
            <Input aria-label="Search chats" name="search" type="search" placeholder="Search name or phone" icon={<Search size={14} />} />
          </form>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {list.isLoading && <Spinner />}
            {list.data?.items.length === 0 && (
              <p className="p-6 text-center text-[13px] text-ink-secondary">{search ? "No chat matches." : "No chats yet."}</p>
            )}
            <ul className="space-y-0.5">
              {list.data?.items.map((conversation) => (
                <ConversationRow
                  key={conversation.uuid}
                  conversation={conversation}
                  active={conversation.uuid === current?.uuid}
                  onOpen={() => setOpen(conversation)}
                />
              ))}
            </ul>
          </div>
        </aside>

        {current ? (
          <Thread
            key={current.uuid}
            conversation={current}
            onBack={() => setOpen(null)}
            onDelete={me.permissions.includes("conversation.delete") ? () => setDeleting(current) : undefined}
          />
        ) : (
          <div className="hidden flex-1 items-center justify-center p-6 md:flex">
            <EmptyState
              icon={<MessagesSquare size={20} />}
              title="Pick a chat"
              description="Choose a customer on the left to read the conversation."
            />
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete chat history"
        message={`Delete the chat with ${deleting ? customerName(deleting) : ""}? It disappears from SellOps and the AI agent forgets it, including an order still waiting for a yes. If they write again, it starts as a new chat.`}
        loading={removing.isLoading}
        onConfirm={async () => {
          setFailure("");
          try {
            await remove(deleting!.uuid).unwrap();
            setOpen(null);
          } catch (error) {
            setFailure(errorMessage(error));
          }
          setDeleting(null);
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
