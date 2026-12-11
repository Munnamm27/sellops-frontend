import { Bot, ImagePlus, Mic, RotateCcw, Send, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, Card, EmptyState, IconButton, Select, Spinner, Textarea } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { askBot, type BotDebug, type BotPart } from "../features/bot/botApi";
import { useUploadChatPhotoMutation, useUploadChatVoiceMutation } from "../features/conversations/conversationsApi";
import { useGetFacebookPagesQuery } from "../features/facebookPages/facebookPagesApi";
import { cn } from "../lib/cn";
import { errorMessage } from "../services/errorMessage";

type Line = { id: number; from: "customer" | "bot" | "silent"; text: string; image?: string; audio?: string; debug?: BotDebug | null };

// the AI's MESSAGE_QUIET_SECONDS and MESSAGE_MAX_WAIT_SECONDS: quick messages are answered together, like on Messenger
const QUIET_MS = 3000;
const MAX_WAIT_MS = 10000;

/** Messages sent but not yet answered, in order; photos and voice notes are still uploading. */
type Burst = { parts: Promise<BotPart>[]; started: number };

const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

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
      {debug.heard && <p className="w-full text-xs text-ink-secondary italic">Heard: “{debug.heard}”</p>}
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
  const [waiting, setWaiting] = useState(false); // messages sent, the agent is waiting for more
  const burst = useRef<Burst | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const answering = useRef<Promise<void>>(Promise.resolve()); // one answer at a time, in order
  const [failure, setFailure] = useState<string | null>(null);
  // the photo the "customer" is about to send, and a local preview of it
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const [uploadPhoto] = useUploadChatPhotoMutation();
  const [uploadVoice] = useUploadChatVoiceMutation();
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const page = pageId || pages.data?.[0]?.page_id || "";

  // braces: newer browsers return a Promise from scrollIntoView, which React would take for a cleanup function
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [lines, sending, waiting]);

  if (!allowed) return <Alert tone="warning">You do not have permission to view Facebook pages.</Alert>;

  const add = (line: Omit<Line, "id">) => setLines((current) => [...current, { ...line, id: current.length }]);

  /** Shows the customer's message at once; the agent answers the burst once the customer pauses. */
  function queue(line: Omit<Line, "id">, part: Promise<BotPart>) {
    const queued = (burst.current ??= { parts: [], started: Date.now() });
    add(line);
    queued.parts.push(part);
    setFailure(null);
    setWaiting(true);
    wait();
  }

  function wait() {
    const queued = burst.current;
    window.clearTimeout(timer.current);
    if (queued) timer.current = window.setTimeout(answer, Math.max(0, Math.min(QUIET_MS, queued.started + MAX_WAIT_MS - Date.now())));
  }

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if ((!text && !photo) || !page) return;
    if (photo) {
      // the AI downloads the photo from storage, the way it downloads a Messenger photo from Facebook
      const uploaded = uploadPhoto(photo.file).unwrap();
      queue(
        { from: "customer", text: "", image: photo.preview },
        uploaded.then(({ image_url }) => ({ image_url })),
      );
    }
    if (text) queue({ from: "customer", text }, Promise.resolve({ text }));
    setDraft("");
    setPhoto(null);
  }

  async function record() {
    if (!page) return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setFailure("The browser could not use the microphone. Allow microphone access for this site and try again.");
      return;
    }
    const recording = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recording.ondataavailable = (event) => chunks.push(event.data);
    recording.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setRecorder(null);
      const audio = new Blob(chunks, { type: recording.mimeType });
      // the AI downloads the recording from storage and transcribes it, like a Messenger voice note
      if (audio.size) queue({ from: "customer", text: "", audio: URL.createObjectURL(audio) }, uploadVoice(audio).unwrap());
      else wait();
    };
    window.clearTimeout(timer.current); // a customer still recording is not finished
    recording.start();
    setRecorder(recording);
  }

  function answer() {
    const queued = burst.current;
    burst.current = null;
    setWaiting(false);
    if (!queued) return;
    answering.current = answering.current.then(async () => {
      setSending(true);
      try {
        const reply = await askBot(page, customer, await Promise.all(queued.parts));
        if (reply.replies.length === 0) add({ from: "silent", text: "No reply: a person has this chat.", debug: reply.debug });
        reply.replies.forEach((text, i) => add({ from: "bot", text, debug: i === reply.replies.length - 1 ? reply.debug : null }));
        reply.photos.forEach((url) => add({ from: "bot", text: "", image: url }));
      } catch (error) {
        setFailure(error instanceof Error ? error.message : errorMessage(error));
      } finally {
        setSending(false);
      }
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line, like Messenger
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  function restart(nextPage = page) {
    if (recorder) {
      recorder.onstop = null; // a recording for the old customer is dropped
      recorder.stop();
      recorder.stream.getTracks().forEach((track) => track.stop());
      setRecorder(null);
    }
    window.clearTimeout(timer.current);
    burst.current = null;
    setWaiting(false);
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
            <p className="pb-1.5 text-xs text-ink-secondary">
              Chatting as <span className="font-mono text-ink">{customer}</span>
            </p>
          </div>

          <div role="log" aria-live="polite" aria-label="Conversation" className="h-[55vh] min-h-72 space-y-3 overflow-y-auto px-4 py-4">
            {lines.length === 0 && (
              <p className="pt-10 text-center text-[13px] text-ink-secondary">
                Try “watch ache?”, “ekta watch nibo”, “amar order kothay?” or “manush er sathe kotha bolte chai”.
                <br />
                Send several quick messages, as customers do: the agent answers them together once you pause for 3 seconds.
              </p>
            )}
            {lines.map((line) => (
              <div key={line.id} className={cn("flex", line.from === "customer" ? "justify-end" : "justify-start")}>
                <div className={cn("flex max-w-[80%] flex-col", line.from === "customer" ? "items-end" : "items-start")}>
                  {line.audio && <audio controls src={line.audio} aria-label="Voice message from the customer" className="h-10" />}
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
            {(sending || waiting || recorder) && (
              <div className="flex items-center gap-2 text-xs text-ink-secondary">
                <Spinner /> {recorder ? "Recording… press stop to send it" : sending ? "The agent is replying…" : "Waiting for more messages…"}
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
            <IconButton label="Send a photo" className="mb-1" onClick={() => picker.current?.click()}>
              <ImagePlus size={18} />
            </IconButton>
            {canRecord &&
              (recorder ? (
                <IconButton label="Stop and send the voice message" className="mb-1 text-danger" onClick={() => recorder.stop()}>
                  <Square size={16} fill="currentColor" />
                </IconButton>
              ) : (
                <IconButton label="Record a voice message" className="mb-1" onClick={() => void record()}>
                  <Mic size={18} />
                </IconButton>
              ))}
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
            <Button type="submit" icon={<Send size={14} />} disabled={!draft.trim() && !photo}>
              Send
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
