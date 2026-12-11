import { baseApi } from "../../services/baseApi";

export type Usage = { input_tokens: number; output_tokens: number; cost: string };

export type Conversation = Usage & {
  uuid: string;
  page: { page_id: string; name: string };
  sender_id: string;
  channel: "messenger" | "playground";
  customer_name: string | null;
  customer_phone: string | null;
  /** the name on the customer's Facebook profile */
  profile_name: string | null;
  /** the AI placed an order in this chat */
  has_order: boolean;
  last_message: string | null;
  last_message_at: string;
};

export type ChatMessage = Usage & {
  uuid: string;
  role: "customer" | "bot";
  text: string | null;
  image_url: string | null;
  /** a customer message sent as voice notes; text is what the AI heard */
  voice: boolean;
  intent: string | null;
  model: string | null;
  /** set on the reply that placed an order */
  order_uuid: string | null;
  created_at: string;
};

export type ConversationStats = { conversations: number; converted: number; orders: number };

type Page<T> = { items: T[]; meta: { totalItems: number; totalPages: number; currentPage: number } };

export const conversationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getConversations: build.query<Page<Conversation>, { page_id?: string; search?: string; limit?: number }>({
      query: (params) => ({ url: "/conversations", params }),
      providesTags: ["Conversation"],
    }),
    // newest first from the API; the page shows them oldest first
    getMessages: build.query<Page<ChatMessage>, { uuid: string; limit: number }>({
      query: ({ uuid, limit }) => ({ url: `/conversations/${uuid}/messages`, params: { limit } }),
      providesTags: ["Conversation"],
    }),
    // date_from included, date_to not; ISO times with a zone
    getConversationStats: build.query<ConversationStats, { date_from: string; date_to: string }>({
      query: (params) => ({ url: "/conversations/stats", params }),
      providesTags: ["Conversation"],
    }),
    // hides the chat in SellOps and makes the AI agent start the customer over; nothing is erased
    deleteConversation: build.mutation<{ message: string }, string>({
      query: (uuid) => ({ url: `/conversations/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Conversation"],
    }),
    // the test chat's "customer" photo; returns a temporary link the AI can download
    uploadChatVoice: build.mutation<{ audio_url: string }, Blob>({
      query: (recording) => {
        const body = new FormData();
        body.append("file", recording, "voice");
        return { url: "/conversations/voice", method: "POST", body };
      },
    }),
    uploadChatPhoto: build.mutation<{ image_url: string }, File>({
      query: (file) => {
        const body = new FormData();
        body.append("file", file);
        return { url: "/conversations/photos", method: "POST", body };
      },
    }),
  }),
});

export const {
  useDeleteConversationMutation,
  useGetConversationsQuery,
  useGetMessagesQuery,
  useGetConversationStatsQuery,
  useUploadChatPhotoMutation,
  useUploadChatVoiceMutation,
} = conversationsApi;
