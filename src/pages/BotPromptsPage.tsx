import { useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { ChevronDown, ChevronRight, Cog, MessageCircle, MessageSquareText, Sparkles } from "lucide-react";
import { Alert, Badge, Button, Card, Modal, Spinner, Textarea } from "../components/ui";
import { cn } from "../lib/cn";
import type { Me } from "../features/auth/authApi";
import { type BotPrompt, useGetBotPromptsQuery, useResetBotPromptMutation, useSetBotPromptMutation } from "../features/botPrompts/botPromptsApi";
import { errorMessage } from "../services/errorMessage";

/** what each step does, in shop words. "parsed": the bot reads the answer in code, so its format must stay. */
const STEPS: Record<string, { title: string; description: string; parsed?: boolean }> = {
  reply: { title: "Small talk", description: "Greetings, thanks and anything that is not about products or orders." },
  "products.answer": { title: "Product answers", description: "Answers questions about products, prices and stock from the search result." },
  "orders.answer": { title: "Order status and payment", description: "Tells customers where their order is and how to pay." },
  "faq.answer": { title: "FAQ answers", description: "Answers questions about the shop from your FAQ page." },
  "order.ask": { title: "Asking for order details", description: "Asks for the name, phone, address or payment method still missing." },
  "router.classify": {
    title: "Understanding the message",
    description: "Reads the chat and decides what the customer wants, which picks the path below.",
    parsed: true,
  },
  "products.search": { title: "Product search phrase", description: "Turns the customer's message into a product search.", parsed: true },
  "order.extract": { title: "Filling the order form", description: "Reads name, phone, address and items from the chat.", parsed: true },
  "order.confirm": { title: "Reading the confirmation", description: "Reads the customer's answer to the order summary.", parsed: true },
};

const placeholders = (text: string) => [...new Set(text.match(/(?<!\{)\{[a-z_]+\}(?!\})/g) ?? [])];

/** the prompt text with save, discard and reset */
export function PromptEditor({ prompt, canEdit }: { prompt: BotPrompt; canEdit: boolean }) {
  const step = STEPS[prompt.key] ?? { title: prompt.key, description: "" };
  const [draft, setDraft] = useState(prompt.text);
  const [confirmReset, setConfirmReset] = useState(false);
  const [save, saving] = useSetBotPromptMutation();
  const [reset, resetting] = useResetBotPromptMutation();
  const changed = draft.trim() !== prompt.text;
  const needed = placeholders(prompt.default);

  return (
    <>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          await save({ key: prompt.key, text: draft });
        }}
      >
        <Textarea
          aria-label={`${step.title} prompt`}
          rows={Math.min(14, Math.max(4, draft.split("\n").length + 1))}
          className="font-mono text-xs leading-relaxed"
          value={draft}
          disabled={!canEdit}
          onChange={(event) => setDraft(event.target.value)}
          hint={[
            step.parsed && "The bot reads this step's answer in code: keep the answer format described in the prompt.",
            needed.length > 0 && `Keep ${needed.join(", ")}: the bot fills it in. Write other braces as {{ }}.`,
          ]
            .filter(Boolean)
            .join(" ")}
        />
        {saving.error && <Alert tone="danger">{errorMessage(saving.error)}</Alert>}
        {resetting.error && <Alert tone="danger">{errorMessage(resetting.error)}</Alert>}
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={!changed || !draft.trim()} loading={saving.isLoading}>
              Save
            </Button>
            {changed && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setDraft(prompt.text)}>
                Discard changes
              </Button>
            )}
            {prompt.custom && (
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)}>
                Reset to default
              </Button>
            )}
          </div>
        )}
      </form>
      {/* inline, not a dialog: this editor also sits inside the workflow popup, and a dialog in a dialog is not drawn */}
      {confirmReset && (
        <div
          role="alertdialog"
          aria-label="Reset to the default prompt?"
          className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-danger-border bg-danger-tint p-3"
        >
          <p className="mr-auto text-xs text-danger-dark">"{step.title}" goes back to the SellOps default. Your text is kept in the history.</p>
          <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            loading={resetting.isLoading}
            onClick={async () => {
              const result = await reset(prompt.key);
              if (!("error" in result)) {
                setConfirmReset(false);
                setDraft(prompt.default);
              }
            }}
          >
            Reset
          </Button>
        </div>
      )}
    </>
  );
}

export function PromptBadges({ prompt }: { prompt: BotPrompt }) {
  return (
    <>
      {STEPS[prompt.key]?.parsed && <Badge tone="warning">Advanced</Badge>}
      <Badge tone={prompt.custom ? "info" : "neutral"}>{prompt.custom ? "Custom" : "Default"}</Badge>
    </>
  );
}

export function PromptCard({ prompt, canEdit }: { prompt: BotPrompt; canEdit: boolean }) {
  const step = STEPS[prompt.key] ?? { title: prompt.key, description: "" };
  return (
    <Card title={step.title} description={step.description} actions={<PromptBadges prompt={prompt} />}>
      <PromptEditor prompt={prompt} canEdit={canEdit} />
    </Card>
  );
}

/** a box in the workflow. With `prompt` it is an AI step whose prompt the shop can edit; otherwise it runs in code. */
type FlowNode = { prompt?: string; title?: string; note: string; kind: "start" | "ai" | "rule" | "fixed" };
type Lane = { when: string; steps: (FlowNode | { fork: { label: string; steps: FlowNode[] }[] })[] };

const ai = (prompt: string, note: string): FlowNode => ({ prompt, note, kind: "ai" });
const rule = (title: string, note: string): FlowNode => ({ title, note, kind: "rule" });

// mirrors sellops-ai/agent/graph/builder.py: change both together
const TRUNK: FlowNode[] = [
  { kind: "start", title: "Customer message", note: "Text, photo or voice note. Messages sent close together are read as one." },
  rule("Staff has the chat?", "If a person took over this chat, the bot stays silent."),
  ai("router.classify", "A photo goes straight to products; a voice note it could not hear gets “please type”."),
];

const LANES: Lane[] = [
  {
    when: "Product question or photo",
    steps: [
      ai("products.search", "Text only: a photo is matched by the picture."),
      rule("Search the catalogue", "By the search phrase, or by the photo."),
      ai("products.answer", "Replies with prices, stock and photos."),
    ],
  },
  {
    when: "Wants to order",
    steps: [
      ai("order.extract", "Reads name, phone, address, items and payment, also mid-order (“Mirpur 10”)."),
      {
        fork: [
          { label: "details missing", steps: [ai("order.ask", "Asks only for what is missing.")] },
          {
            label: "all details given",
            steps: [
              rule("Show the summary", "Lists items, delivery charge and total."),
              ai("order.confirm", "Yes places the order, change edits it, no drops it."),
            ],
          },
        ],
      },
    ],
  },
  {
    when: "Order status or payment",
    steps: [rule("Look up their orders", "Finds this customer's orders."), ai("orders.answer", "Replies with status or how to pay.")],
  },
  { when: "Shop question", steps: [ai("faq.answer", "Uses the answers on your FAQ page.")] },
  { when: "Wants a person", steps: [rule("Hand to staff", "Opens a hand-off; the bot stays silent until it is resolved.")] },
  {
    when: "Voice note not heard",
    steps: [{ kind: "fixed", title: "Ask to type", note: "Sends a fixed Bangla and English message asking the customer to type." }],
  },
  { when: "Small talk or anything else", steps: [ai("reply", "Greetings, thanks and general chat.")] },
];

const KIND = {
  start: { icon: MessageCircle, label: "Start", box: "border-brand-border bg-brand-tint" },
  ai: { icon: Sparkles, label: "AI step", box: "border-line-strong bg-card shadow-card hover:border-brand hover:shadow-float" },
  rule: { icon: Cog, label: "Rule", box: "border-dashed border-line-strong bg-surface hover:border-ink-secondary" },
  fixed: { icon: MessageSquareText, label: "Fixed message", box: "border-dashed border-line-strong bg-surface hover:border-ink-secondary" },
};

function Box({ node, prompts, onOpen }: { node: FlowNode; prompts: Map<string, BotPrompt>; onOpen: (node: FlowNode) => void }) {
  const kind = KIND[node.kind];
  const prompt = node.prompt ? prompts.get(node.prompt) : undefined;
  const Icon = kind.icon;
  return (
    <button
      type="button"
      onClick={() => onOpen(node)}
      className={cn(
        "flex w-40 shrink-0 flex-col gap-1 rounded-lg border p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-brand",
        kind.box,
      )}
    >
      <span className="flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-wide text-ink-secondary">
        <span className="flex items-center gap-1 whitespace-nowrap">
          <Icon size={12} aria-hidden />
          {kind.label}
        </span>
        {prompt?.custom && <Badge tone="info">Custom</Badge>}
      </span>
      <span className="text-[13px] font-semibold leading-snug text-heading">{title(node)}</span>
      <span className="text-[11px] leading-snug text-ink-secondary">{node.note}</span>
    </button>
  );
}

const title = (node: FlowNode) => node.title ?? STEPS[node.prompt!]?.title ?? node.prompt!;

function Arrow({ label, down = false }: { label?: string; down?: boolean }) {
  if (down)
    return (
      <div className="flex flex-col items-center text-line-strong" aria-hidden>
        <span className="h-4 w-px bg-current" />
        <ChevronDown size={14} className="-mt-1.5" />
      </div>
    );
  return (
    <div className="flex shrink-0 flex-col items-center justify-center text-line-strong" aria-hidden={!label}>
      {label && <span className="mb-0.5 whitespace-nowrap text-[10px] text-ink-secondary">{label}</span>}
      <span className="flex items-center">
        <span className={cn("h-px bg-current", label ? "w-24" : "w-5")} />
        <ChevronRight size={14} className="-ml-1.5" />
      </span>
    </div>
  );
}

function Steps({ steps, prompts, onOpen }: { steps: Lane["steps"]; prompts: Map<string, BotPrompt>; onOpen: (node: FlowNode) => void }) {
  return (
    <div className="flex items-center">
      {steps.map((step, i) => (
        <div key={i} className="flex items-center">
          {i > 0 && !("fork" in step) && <Arrow />}
          {"fork" in step ? (
            <div className="flex flex-col gap-2">
              {step.fork.map((branch) => (
                <div key={branch.label} className="flex items-center">
                  <Arrow label={branch.label} />
                  <Steps steps={branch.steps} prompts={prompts} onOpen={onOpen} />
                </div>
              ))}
            </div>
          ) : (
            <Box node={step} prompts={prompts} onOpen={onOpen} />
          )}
        </div>
      ))}
    </div>
  );
}

export function BotPromptsPage() {
  const me = useOutletContext<Me>();
  const canView = me.permissions.includes("bot_prompt.view");
  const canEdit = me.permissions.includes("bot_prompt.update");
  const prompts = useGetBotPromptsQuery(undefined, { skip: !canView });
  const [open, setOpen] = useState<FlowNode | null>(null);

  if (!canView) return <Alert tone="warning">You do not have permission to view the AI agent's prompts.</Alert>;
  if (prompts.error) return <Alert tone="danger">{errorMessage(prompts.error)}</Alert>;
  if (!prompts.data) return <Spinner />;

  const byKey = new Map(prompts.data.map((p) => [p.key, p]));
  const inFlow = new Set(
    [...TRUNK, ...LANES.flatMap((lane) => lane.steps.flatMap((s) => ("fork" in s ? s.fork.flatMap((b) => b.steps) : [s])))].map((n) => n.prompt),
  );
  const others = prompts.data.filter((p) => !inFlow.has(p.key));
  const selected = open?.prompt ? byKey.get(open.prompt) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Prompts"
        description="How your AI agent handles a chat, step by step. Click an AI step to edit its prompt. Changes reach the agent within 5 minutes."
      />
      <Card>
        <div className="mb-4 flex flex-wrap gap-4 text-xs text-ink-secondary">
          {(["ai", "rule", "fixed"] as const).map((kind) => {
            const Icon = KIND[kind].icon;
            return (
              <span key={kind} className="flex items-center gap-1.5">
                <span className={cn("grid size-5 place-items-center rounded border", KIND[kind].box)}>
                  <Icon size={11} aria-hidden />
                </span>
                {kind === "ai" ? "AI step: its prompt is editable" : kind === "rule" ? "Rule: runs in code" : "Fixed message"}
              </span>
            );
          })}
        </div>
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max items-center">
            {/* the router sits level with the middle path: an invisible copy of the boxes above it balances them below */}
            <div className="mr-6 flex flex-col items-center">
              {TRUNK.map((node, i) => (
                <div key={i} className="relative flex flex-col items-center">
                  {i > 0 && <Arrow down />}
                  <Box node={node} prompts={byKey} onOpen={setOpen} />
                  {i === TRUNK.length - 1 && <span aria-hidden className="absolute left-full top-[calc(50%+0.75rem)] h-px w-6 bg-line-strong" />}
                </div>
              ))}
              <div aria-hidden className="invisible flex flex-col items-center">
                {TRUNK.slice(0, -1).map((node, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <Arrow down />
                    <Box node={node} prompts={byKey} onOpen={setOpen} />
                  </div>
                ))}
              </div>
            </div>
            <ol aria-label="Paths after the message is understood">
              {LANES.map((lane, i) => (
                <li key={lane.when} className="relative flex items-center py-1.5 pl-6">
                  {/* the bus: a vertical line joining every path, cut at the first and last */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-0 w-px bg-line-strong",
                      i === 0 ? "bottom-0 top-1/2" : i === LANES.length - 1 ? "top-0 bottom-1/2" : "inset-y-0",
                    )}
                  />
                  <span aria-hidden className="absolute left-0 top-1/2 h-px w-6 bg-line-strong" />
                  <span className="mr-3 w-28 shrink-0 rounded-md bg-hover px-2 py-1 text-[11px] font-medium text-heading">{lane.when}</span>
                  <Steps steps={lane.steps} prompts={byKey} onOpen={setOpen} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Card>

      {others.length > 0 && (
        <>
          <h2 className="-mb-2 text-sm font-semibold text-heading">Other prompts</h2>
          {others.map((prompt) => (
            <PromptCard key={`${prompt.key}:${prompt.text}`} prompt={prompt} canEdit={canEdit} />
          ))}
        </>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? title(open) : ""} wide={!!selected}>
        {open && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-ink-secondary">{(open.prompt && STEPS[open.prompt]?.description) || open.note}</p>
            {selected ? (
              <>
                <div className="flex gap-2">
                  <PromptBadges prompt={selected} />
                </div>
                <PromptEditor key={`${selected.key}:${selected.text}`} prompt={selected} canEdit={canEdit} />
              </>
            ) : open.prompt ? (
              <Alert tone="warning">This prompt is not available yet. The agent uses its built-in text.</Alert>
            ) : (
              <p className="text-sm">
                {open.kind === "fixed" ? "This message is fixed in the agent's code." : "This step runs in code and has no prompt to edit."}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
