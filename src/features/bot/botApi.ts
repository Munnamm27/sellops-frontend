/** The AI gateway's test chat: the same webhook Messenger uses, with "object": "playground". */

const GATEWAY = import.meta.env.VITE_AI_GATEWAY_URL ?? "http://localhost:8001";

/** How the agent handled one message. */
export type BotDebug = {
  /** router: a new turn; confirmation: the reply to an order summary; silent: a person has the chat */
  route: "router" | "confirmation" | "silent";
  intent: string | null;
  router_tier: string | null;
  confirmation: "YES" | "CHANGE" | "NO" | "OTHER" | null;
  waiting_for_yes: boolean;
  handed_off: boolean;
};

/** photos: links to product photos sent after the replies, as Messenger would show them */
export type BotAnswer = { replies: string[]; photos: string[]; debug: BotDebug | null };

/** Several texts are sent as quick separate messages, which the agent answers together. */
export async function askBot(pageId: string, senderId: string, texts: string[], imageUrl?: string): Promise<BotAnswer> {
  // a photo goes as a Messenger image attachment, its own message, as Facebook sends it
  const messages = [...(imageUrl ? [{ attachments: [{ type: "image", payload: { url: imageUrl } }] }] : []), ...texts.map((text) => ({ text }))];
  const events = messages.map((message) => ({ sender: { id: senderId }, recipient: { id: pageId }, message }));
  let response: Response;
  try {
    response = await fetch(`${GATEWAY}/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ object: "playground", entry: [{ id: pageId, messaging: events }] }),
    });
  } catch {
    throw new Error(`Cannot reach the AI gateway at ${GATEWAY}. Is it running?`);
  }
  if (response.status === 404) throw new Error("The test chat is turned off in the AI gateway (set PLAYGROUND_ENABLED=true).");
  if (!response.ok) throw new Error(`The AI gateway answered with an error (${response.status}).`);
  const data: { replies: string[]; photos?: string[]; debug: Array<BotDebug | null> } = await response.json();
  return { replies: data.replies, photos: data.photos ?? [], debug: data.debug[0] ?? null };
}
