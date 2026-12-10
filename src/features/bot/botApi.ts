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

export type BotAnswer = { replies: string[]; debug: BotDebug | null };

export async function askBot(pageId: string, senderId: string, text: string): Promise<BotAnswer> {
  const event = { sender: { id: senderId }, recipient: { id: pageId }, message: { text } };
  let response: Response;
  try {
    response = await fetch(`${GATEWAY}/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ object: "playground", entry: [{ id: pageId, messaging: [event] }] }),
    });
  } catch {
    throw new Error(`Cannot reach the AI gateway at ${GATEWAY}. Is it running?`);
  }
  if (response.status === 404) throw new Error("The test chat is turned off in the AI gateway (set PLAYGROUND_ENABLED=true).");
  if (!response.ok) throw new Error(`The AI gateway answered with an error (${response.status}).`);
  const data: { replies: string[]; debug: Array<BotDebug | null> } = await response.json();
  return { replies: data.replies, debug: data.debug[0] ?? null };
}
