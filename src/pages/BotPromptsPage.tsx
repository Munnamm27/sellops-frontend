import { useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { ChevronRight } from "lucide-react";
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

// the prompts in the order a chat uses them. Mirrors sellops-ai/agent/graph/builder.py at a high level: change both together
const ROUTER = "router.classify";
const LANES: { when: string; steps: string[] }[] = [
  { when: "Product question", steps: ["products.search", "products.answer"] },
  { when: "Wants to order", steps: ["order.extract", "order.ask", "order.confirm"] },
  { when: "Order status or payment", steps: ["orders.answer"] },
  { when: "Shop question", steps: ["faq.answer"] },
  { when: "Small talk", steps: ["reply"] },
];

function Box({ prompt, onOpen }: { prompt: BotPrompt; onOpen: (key: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(prompt.key)}
      className="flex w-36 shrink-0 flex-col items-start gap-1 rounded-lg border border-line-strong bg-card px-3 py-2.5 text-left text-[13px] font-semibold text-heading shadow-card transition hover:border-brand hover:shadow-float focus-visible:outline-2 focus-visible:outline-brand"
    >
      {STEPS[prompt.key]?.title ?? prompt.key}
      {prompt.custom && <Badge tone="info">Custom</Badge>}
    </button>
  );
}

const line = "bg-line-strong";
const Arrow = () => (
  <span className="flex shrink-0 items-center text-line-strong" aria-hidden>
    <span className={cn("h-px w-5", line)} />
    <ChevronRight size={14} className="-ml-1.5" />
  </span>
);

export function BotPromptsPage() {
  const me = useOutletContext<Me>();
  const canView = me.permissions.includes("bot_prompt.view");
  const canEdit = me.permissions.includes("bot_prompt.update");
  const prompts = useGetBotPromptsQuery(undefined, { skip: !canView });
  const [open, setOpen] = useState<string | null>(null);

  if (!canView) return <Alert tone="warning">You do not have permission to view the AI agent's prompts.</Alert>;
  if (prompts.error) return <Alert tone="danger">{errorMessage(prompts.error)}</Alert>;
  if (!prompts.data) return <Spinner />;

  const byKey = new Map(prompts.data.map((p) => [p.key, p]));
  const inFlow = new Set([ROUTER, ...LANES.flatMap((lane) => lane.steps)]);
  const others = prompts.data.filter((p) => !inFlow.has(p.key));
  const lanes = LANES.map((lane) => ({ ...lane, steps: lane.steps.flatMap((key) => byKey.get(key) ?? []) })).filter((lane) => lane.steps.length);
  const router = byKey.get(ROUTER);
  const selected = open ? byKey.get(open) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Prompts"
        description="The prompts your AI agent uses in a chat. Click one to edit it. Changes reach the agent within 5 minutes."
      />
      <Card>
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max items-center">
            <span className="rounded-full border border-brand-border bg-brand-tint px-3 py-1.5 text-xs font-medium text-brand-dark">
              Customer message
            </span>
            <Arrow />
            {router && <Box prompt={router} onOpen={setOpen} />}
            <span className={cn("h-px w-6", line)} aria-hidden />
            <ol aria-label="What happens next">
              {lanes.map((lane, i) => (
                <li key={lane.when} className="relative flex items-center py-1.5 pl-6">
                  {/* the bus: a vertical line joining every path, cut at the first and last */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-0 w-px",
                      line,
                      i === 0 ? "bottom-0 top-1/2" : i === lanes.length - 1 ? "bottom-1/2 top-0" : "inset-y-0",
                    )}
                  />
                  <span aria-hidden className={cn("absolute left-0 top-1/2 h-px w-6", line)} />
                  <span className="mr-3 w-32 shrink-0 text-xs font-medium text-ink-secondary">{lane.when}</span>
                  {lane.steps.map((prompt, j) => (
                    <span key={prompt.key} className="flex items-center">
                      {j > 0 && <Arrow />}
                      <Box prompt={prompt} onOpen={setOpen} />
                    </span>
                  ))}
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

      <Modal open={!!selected} onClose={() => setOpen(null)} title={selected ? (STEPS[selected.key]?.title ?? selected.key) : ""} wide>
        {selected && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-ink-secondary">{STEPS[selected.key]?.description}</p>
            <div className="flex gap-2">
              <PromptBadges prompt={selected} />
            </div>
            <PromptEditor key={`${selected.key}:${selected.text}`} prompt={selected} canEdit={canEdit} />
          </div>
        )}
      </Modal>
    </div>
  );
}
