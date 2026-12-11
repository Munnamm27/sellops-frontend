import { baseApi } from "../../services/baseApi";

export type Faq = { uuid: string; question: string; answer: string; updated_at: string };
type FaqWrite = { question: string; answer: string };

export const faqsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFaqs: build.query<Faq[], void>({
      query: () => "/faqs",
      providesTags: ["Faq"],
    }),
    createFaq: build.mutation<Faq, FaqWrite>({
      query: (body) => ({ url: "/faqs", method: "POST", body }),
      invalidatesTags: ["Faq"],
    }),
    updateFaq: build.mutation<Faq, FaqWrite & { uuid: string }>({
      query: ({ uuid, ...body }) => ({ url: `/faqs/${uuid}`, method: "PUT", body }),
      invalidatesTags: ["Faq"],
    }),
    deleteFaq: build.mutation<void, string>({
      query: (uuid) => ({ url: `/faqs/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Faq"],
    }),
  }),
});

export const { useGetFaqsQuery, useCreateFaqMutation, useUpdateFaqMutation, useDeleteFaqMutation } = faqsApi;
