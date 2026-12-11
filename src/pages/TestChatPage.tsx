import { Bot, ImagePlus, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, Card, Checkbox, EmptyState, IconButton, Select, Spinner, Textarea } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { askBot, type BotDebug } from "../features/bot/botApi";
import { useUploadChatPhotoMutation } from "../features/conversations/conversationsApi";
import { useGetFacebookPagesQuery } from "../features/facebookPages/facebookPagesApi";
import { cn } from "../lib/cn";
import { errorMessage } from "../services/errorMessage";

type Line = { id: number; from: "customer" | "bot" | "silent"; text: string; image?: string; debug?: BotDebug | null };

const newCustomer = () => `test-${Math.random().toString(36).slice(2, 10)}`;

/** How the agent handled the message, in a few badges. */
function Route({ debug }: { debug: BotDebug }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {debug.route === "confirmation" && <Badge tone="purple">reply to summary: {debug.confirmation ?? "something else"}</Badge>}
      {(debug.route === "router" || (debug.route === "confirmation" && !debug.confirmation)) && debug.intent && (
        <>
          <Badge tone="info">{debug.intent}</Badge>
          <Badge>via {debug.router_tier}</Badge>
        </>
      )}
      {debug.waiting_for_yes && (
        <Badge tone="warning" dot>
          waiting for yes
        </Badge>
      )}
      {debug.handed_off && (
        <Badge tone="danger" dot>
          a person has this chat
        </Badge>
      )}
    </div>
  );
}

export function TestChatPage() {
  const me = useOutletContext<Me>();
  const allowed = me.permissions.includes("facebook_page.view");
  const pages = useGetFacebookPagesQuery(undefined, { skip: !allowed });
  const [pageId, setPageId] = useState("");
  const [customer, setCustomer] = useState(newCustomer);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  // each line goes as its own quick message, the way customers often type
  const [burst, setBurst] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // the photo the "customer" is about to send, and a local preview of it
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const [uploadPhoto] = useUploadChatPhotoMutation();
  const picker = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const page = pageId || pages.data?.[0]?.page_id || "";

  // braces: newer browsers return a Promise from scrollIntoView, which React would take for a cleanup function
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [lines, sending]);

  if (!allowed) return <Alert tone="warning">You do not have permission to view Facebook pages.</Alert>;

  const add = (line: Omit<Line, "id">) => setLines((current) => [...current, { ...line, id: current.length }]);

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if ((!text && !photo) || !page || sending) return;
    const sent = photo;
    const texts = burst
      ? text
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
      : text
        ? [text]
        : [];
    if (sent) add({ from: "customer", text: "", image: sent.preview });
    texts.forEach((line) => add({ from: "customer", text: line }));
    setDraft("");
    setPhoto(null);
    setFailure(null);
    setSending(true);
    try {
      // the AI downloads the photo from storage, the way it downloads a Messenger photo from Facebook
      const imageUrl = sent ? (await uploadPhoto(sent.file).unwrap()).image_url : undefined;
      const answer = await askBot(page, customer, texts, imageUrl);
      if (answer.replies.length === 0) add({ from: "silent", text: "No reply: a person has this chat.", debug: answer.debug });
      answer.replies.forEach((reply, i) => add({ from: "bot", text: reply, debug: i === answer.replies.length - 1 ? answer.debug : null }));
      answer.photos.forEach((url) => add({ from: "bot", text: "", image: url }));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : errorMessage(error));
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line, like Messenger
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  function restart(nextPage = page) {
    setPageId(nextPage);
    setCustomer(newCustomer());
    setLines([]);
    setPhoto(null);
    setFailure(null);
  }

  function pick(file: File | undefined) {
    if (file) setPhoto({ file, preview: URL.createObjectURL(file) });
    if (picker.current) picker.current.value = ""; // picking the same file again still fires onChange
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test chat"
        description="Talk to the AI agent the way a customer would on Messenger. It uses the same webhook, and real orders are placed in your shop."
        action={
          <Button variant="outline" icon={<RotateCcw size={14} />} onClick={() => restart()} disabled={!page}>
            New customer
          </Button>
        }
      />

      {pages.error && <Alert tone="danger">{errorMessage(pages.error)}</Alert>}
      {pages.isLoading && <Spinner />}
      {pages.data?.length === 0 && (
        <EmptyState
          icon={<Bot size={20} />}
          title="No Facebook page connected"
          description="The agent answers for a connected page's shop. Connect one first, then test it here."
        />
      )}

      {!!pages.data?.length && (
        <Card className="!p-0">
          <div className="flex flex-wrap items-end gap-3 border-b border-line px-4 py-3">
            <div className="w-64 max-w-full">
              <Select
                label="Facebook page"
                value={page}
                onChange={(event) => restart(event.target.value)}
                options={pages.data.map((p) => ({ value: p.page_id, label: p.name }))}
              />
            </div>
            <div className="pb-1.5">
              <Checkbox
                label="Send each line as its own message"
                description="Tests quick messages, which the agent answers together."
                checked={burst}
                onChange={(event) => setBurst(event.target.checked)}
              />
            </div>
            <p className="pb-1.5 text-xs text-ink-secondary">
              Chatting as <span className="font-mono text-ink">{customer}</span>
            </p>
          </div>

          <div role="log" aria-live="polite" aria-label="Conversation" className="h-[55vh] min-h-72 space-y-3 overflow-y-auto px-4 py-4">
            {lines.length === 0 && (
              <p className="pt-10 text-center text-[13px] text-ink-secondary">
                Try “watch ache?”, “ekta watch nibo”, “amar order kothay?” or “manush er sathe kotha bolte chai”.
              </p>
            )}
            {lines.map((line) => (
              <div key={line.id} className={cn("flex", line.from === "customer" ? "justify-end" : "justify-start")}>
                <div className={cn("flex max-w-[80%] flex-col", line.from === "customer" ? "items-end" : "items-start")}>
                  {line.image && (
                    <a href={line.image} target="_blank" rel="noreferrer" className={cn(line.text && "mb-1")}>
                      <img
                        src={line.image}
                        alt={line.from === "customer" ? "Photo from the customer" : "Product photo"}
                        // fixed height: the chat does not jump when the photo loads after the scroll to the bottom
                        className="h-48 w-auto rounded-2xl border border-line"
                      />
                    </a>
                  )}
                  {line.text && (
                    <div
                      className={cn(
                        "whitespace-pre-wrap rounded-2xl px-3 py-2 text-[13px] leading-relaxed",
                        line.from === "customer" && "rounded-br-md bg-brand text-white",
                        line.from === "bot" && "rounded-bl-md border border-line bg-hover text-ink",
                        line.from === "silent" && "border border-dashed border-line-strong text-ink-secondary italic",
                      )}
                    >
                      {line.text}
                    </div>
                  )}
                  {line.debug && <Route debug={line.debug} />}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-ink-secondary">
                <Spinner /> The agent is replying…
              </div>
            )}
            <div ref={bottom} />
          </div>

          {failure && (
            <div className="px-4 pb-3">
              <Alert tone="danger">{failure}</Alert>
            </div>
          )}

          {photo && (
            <div className="flex items-start gap-1 border-t border-line px-4 pt-3">
              <img src={photo.preview} alt="Photo to send" className="h-16 rounded-lg border border-line" />
              <IconButton label="Remove photo" onClick={() => setPhoto(null)}>
                <X size={14} />
              </IconButton>
            </div>
          )}
          <form onSubmit={send} className="flex items-end gap-2 border-t border-line px-4 py-3">
            {/* accept image/* lets phones offer the camera as well as the gallery */}
            <input ref={picker} type="file" accept="image/*" className="hidden" onChange={(event) => pick(event.target.files?.[0])} />
            <IconButton label="Send a photo" className="mb-1" onClick={() => picker.current?.click()} disabled={sending}>
              <ImagePlus size={18} />
            </IconButton>
            <div className="flex-1">
              <Textarea
                label="Message"
                rows={2}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Write as the customer… (Enter to send)"
              />
            </div>
            <Button type="submit" icon={<Send size={14} />} loading={sending} disabled={!draft.trim() && !photo}>
              Send
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
