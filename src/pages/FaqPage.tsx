import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { FormModal } from "../components/FormModal";
import { PageHeader } from "../components/PageHeader";
import { Alert, Button, ConfirmDialog, IconButton, Input, Table, Textarea } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetBotPromptsQuery } from "../features/botPrompts/botPromptsApi";
import { type Faq, useCreateFaqMutation, useDeleteFaqMutation, useGetFaqsQuery, useUpdateFaqMutation } from "../features/faqs/faqsApi";
import { errorMessage } from "../services/errorMessage";
import { PromptCard } from "./BotPromptsPage";

export function FaqPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const faqs = useGetFaqsQuery(undefined, { skip: !can("faq.view") });
  const faqPrompt = useGetBotPromptsQuery(undefined, { skip: !can("bot_prompt.view") }).data?.find((p) => p.key === "faq.answer");
  const [remove, removing] = useDeleteFaqMutation();
  /** "new" while adding */
  const [editing, setEditing] = useState<Faq | "new" | null>(null);
  const [deleting, setDeleting] = useState<Faq | null>(null);
  const [failure, setFailure] = useState("");

  if (!can("faq.view")) return <Alert tone="warning">You do not have permission to view the FAQ.</Alert>;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="FAQ"
        description="Questions customers often ask. The AI agent answers them from here, and only from here, in the customer's language."
        action={
          can("faq.create") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setEditing("new")}>
              Add question
            </Button>
          )
        }
      />
      {failure && <Alert tone="danger">{failure}</Alert>}
      {faqs.error ? (
        <Alert tone="danger">{errorMessage(faqs.error)}</Alert>
      ) : (
        <Table<Faq>
          loading={faqs.isLoading}
          rows={faqs.data ?? []}
          rowKey={(faq) => faq.uuid}
          emptyTitle="No questions yet. Add delivery times, return policy, shop location…"
          columns={[
            { header: "Question", cell: (faq) => <span className="font-medium text-heading">{faq.question}</span> },
            { header: "Answer", cell: (faq) => <span className="line-clamp-2 whitespace-pre-line text-ink-secondary">{faq.answer}</span> },
            {
              header: "Actions",
              numeric: true,
              cell: (faq) => (
                <span className="flex justify-end gap-1">
                  {can("faq.update") && (
                    <IconButton label={`Edit "${faq.question}"`} onClick={() => setEditing(faq)}>
                      <Pencil size={15} />
                    </IconButton>
                  )}
                  {can("faq.delete") && (
                    <IconButton label={`Delete "${faq.question}"`} tone="danger" onClick={() => setDeleting(faq)}>
                      <Trash2 size={15} />
                    </IconButton>
                  )}
                </span>
              ),
            },
          ]}
        />
      )}

      {faqPrompt && <PromptCard key={faqPrompt.text} prompt={faqPrompt} canEdit={can("bot_prompt.update")} />}

      {editing && <FaqForm faq={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete question"
        message={`Delete "${deleting?.question}"? The AI agent stops using it right away.`}
        loading={removing.isLoading}
        onConfirm={async () => {
          setFailure("");
          try {
            await remove(deleting!.uuid).unwrap();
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

function FaqForm({ faq, onClose }: { faq?: Faq; onClose: () => void }) {
  const [create] = useCreateFaqMutation();
  const [update] = useUpdateFaqMutation();
  return (
    <FormModal
      title={faq ? "Edit question" : "New question"}
      submitLabel={faq ? "Save" : "Add question"}
      variant={faq ? "primary" : "create"}
      onClose={onClose}
      onSubmit={(form) => {
        const body = { question: String(form.get("question")).trim(), answer: String(form.get("answer")).trim() };
        return faq ? update({ uuid: faq.uuid, ...body }).unwrap() : create(body).unwrap();
      }}
    >
      <Input label="Question" name="question" placeholder="e.g. Delivery koto din lage?" defaultValue={faq?.question} maxLength={300} required />
      <Textarea
        label="Answer"
        name="answer"
        rows={5}
        placeholder="e.g. Dhaka-y 1-2 din, Dhakar baire 3-5 din."
        hint="Write it in any language; the agent replies in the customer's."
        defaultValue={faq?.answer}
        maxLength={2000}
        required
      />
    </FormModal>
  );
}
