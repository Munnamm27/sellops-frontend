import { useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, Card, ConfirmDialog, Spinner, Textarea } from "../components/ui";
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
    description: "Decides what the customer wants when simpler checks are unsure.",
    parsed: true,
  },
  "products.search": { title: "Product search phrase", description: "Turns the customer's message into a product search.", parsed: true },
  "order.extract": { title: "Filling the order form", description: "Reads name, phone, address and items from the chat.", parsed: true },
  "order.confirm": { title: "Reading the confirmation", description: "Reads the customer's answer to the order summary.", parsed: true },
};

const placeholders = (text: string) => [...new Set(text.match(/(?<!\{)\{[a-z_]+\}(?!\})/g) ?? [])];

export function PromptCard({ prompt, canEdit }: { prompt: BotPrompt; canEdit: boolean }) {
  const step = STEPS[prompt.key] ?? { title: prompt.key, description: "" };
  const [draft, setDraft] = useState(prompt.text);
  const [confirmReset, setConfirmReset] = useState(false);
  const [save, saving] = useSetBotPromptMutation();
  const [reset, resetting] = useResetBotPromptMutation();
  const changed = draft.trim() !== prompt.text;
  const needed = placeholders(prompt.default);

  return (
    <Card
      title={step.title}
      description={step.description}
      actions={
        <>
          {step.parsed && <Badge tone="warning">Advanced</Badge>}
          <Badge tone={prompt.custom ? "info" : "neutral"}>{prompt.custom ? "Custom" : "Default"}</Badge>
        </>
      }
    >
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
      <ConfirmDialog
        open={confirmReset}
        title="Reset to the default prompt?"
        message={`"${step.title}" goes back to the SellOps default. Your text is kept in the history.`}
        confirmLabel="Reset"
        loading={resetting.isLoading}
        onClose={() => setConfirmReset(false)}
        onConfirm={async () => {
          const result = await reset(prompt.key);
          if (!("error" in result)) {
            setConfirmReset(false);
            setDraft(prompt.default);
          }
        }}
      />
    </Card>
  );
}

export function BotPromptsPage() {
  const me = useOutletContext<Me>();
  const canView = me.permissions.includes("bot_prompt.view");
  const canEdit = me.permissions.includes("bot_prompt.update");
  const prompts = useGetBotPromptsQuery(undefined, { skip: !canView });

  if (!canView) return <Alert tone="warning">You do not have permission to view the AI agent's prompts.</Alert>;
  if (prompts.error) return <Alert tone="danger">{errorMessage(prompts.error)}</Alert>;
  if (!prompts.data) return <Spinner />;

  const byKey = new Map(prompts.data.map((p) => [p.key, p]));
  const ordered = [...Object.keys(STEPS).filter((key) => byKey.has(key)), ...prompts.data.map((p) => p.key).filter((key) => !(key in STEPS))];
  const group = (parsed: boolean) => ordered.filter((key) => !!STEPS[key]?.parsed === parsed).map((key) => byKey.get(key)!);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Prompts"
        description="The instructions your AI agent follows in each step of a chat. Changes reach the agent within 5 minutes."
      />
      <h2 className="-mb-2 text-sm font-semibold text-heading">Replies to customers</h2>
      {group(false).map((prompt) => (
        <PromptCard key={`${prompt.key}:${prompt.text}`} prompt={prompt} canEdit={canEdit} />
      ))}
      <h2 className="-mb-2 text-sm font-semibold text-heading">Behind the scenes</h2>
      <p className="-mt-3 text-xs text-ink-secondary">
        The customer never sees these answers. Change them only if you test the result in the Test chat.
      </p>
      {group(true).map((prompt) => (
        <PromptCard key={`${prompt.key}:${prompt.text}`} prompt={prompt} canEdit={canEdit} />
      ))}
    </div>
  );
}
