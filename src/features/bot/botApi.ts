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
  /** what the customer's voice notes were transcribed as */
  heard: string | null;
};

/** One customer message: typed text, or a photo or voice note already in storage for the AI to download. */
export type BotPart = { text: string } | { image_url: string } | { audio_url: string };

/** photos: links to product photos sent after the replies, as Messenger would show them */
export type BotAnswer = { replies: string[]; photos: string[]; debug: BotDebug | null };

/** Several parts are sent as quick separate messages, in order, which the agent answers together. */
export async function askBot(pageId: string, senderId: string, parts: BotPart[]): Promise<BotAnswer> {
  // photos and voice notes go as Messenger attachments, so the agent sees exactly what Facebook would send
  const messages = parts.map((part) =>
    "text" in part
      ? { text: part.text }
      : "image_url" in part
        ? { attachments: [{ type: "image", payload: { url: part.image_url } }] }
        : { attachments: [{ type: "audio", payload: { url: part.audio_url } }] },
  );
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
