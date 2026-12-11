import { baseApi } from "../../services/baseApi";

export type BotPrompt = {
  key: string;
  text: string;
  /** this shop's own text, not the default */
  custom: boolean;
  default: string;
};

export const botPromptsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBotPrompts: build.query<BotPrompt[], void>({
      query: () => "/bot-prompts",
      providesTags: ["BotPrompt"],
    }),
    setBotPrompt: build.mutation<BotPrompt[], { key: string; text: string }>({
      query: ({ key, text }) => ({ url: `/bot-prompts/${key}`, method: "PUT", body: { text } }),
      invalidatesTags: ["BotPrompt"],
    }),
    resetBotPrompt: build.mutation<BotPrompt[], string>({
      query: (key) => ({ url: `/bot-prompts/${key}`, method: "DELETE" }),
      invalidatesTags: ["BotPrompt"],
    }),
  }),
});

export const { useGetBotPromptsQuery, useSetBotPromptMutation, useResetBotPromptMutation } = botPromptsApi;
