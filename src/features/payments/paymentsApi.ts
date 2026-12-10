import { baseApi } from "../../services/baseApi";

export type PaymentMethod = {
  uuid: string;
  name: string;
  requires_transaction_id: boolean;
  requires_phone: boolean;
  is_active: boolean;
};

export type PaymentInput = {
  method_uuid: string;
  amount: string;
  transaction_id: string | null;
  phone: string | null;
  note: string | null;
};

export const paymentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPaymentMethods: build.query<PaymentMethod[], void>({
      query: () => "/payment-methods",
      providesTags: ["PaymentMethod"],
    }),
    createPaymentMethod: build.mutation<PaymentMethod, Omit<PaymentMethod, "uuid">>({
      query: (body) => ({ url: "/payment-methods", method: "POST", body }),
      invalidatesTags: ["PaymentMethod"],
    }),
    updatePaymentMethod: build.mutation<PaymentMethod, PaymentMethod>({
      query: ({ uuid, ...body }) => ({ url: `/payment-methods/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["PaymentMethod"],
    }),
    deletePaymentMethod: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/payment-methods/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["PaymentMethod"],
    }),
    addPayment: build.mutation<unknown, PaymentInput & { order: string }>({
      query: ({ order, ...body }) => ({ url: `/orders/${order}/payments`, method: "POST", body }),
      invalidatesTags: ["Order"],
    }),
    editPayment: build.mutation<unknown, PaymentInput & { order: string; uuid: string }>({
      query: ({ order, uuid, ...body }) => ({ url: `/orders/${order}/payments/${uuid}/edit`, method: "PUT", body }),
      invalidatesTags: ["Order"],
    }),
    approvePayment: build.mutation<unknown, { order: string; uuid: string }>({
      query: ({ order, uuid }) => ({ url: `/orders/${order}/payments/${uuid}/approve`, method: "POST" }),
      invalidatesTags: ["Order"],
    }),
    rejectPayment: build.mutation<unknown, { order: string; uuid: string }>({
      query: ({ order, uuid }) => ({ url: `/orders/${order}/payments/${uuid}/reject`, method: "POST" }),
      invalidatesTags: ["Order"],
    }),
    removePayment: build.mutation<unknown, { order: string; uuid: string }>({
      query: ({ order, uuid }) => ({ url: `/orders/${order}/payments/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Order"],
    }),
  }),
});

export const {
  useGetPaymentMethodsQuery,
  useCreatePaymentMethodMutation,
  useUpdatePaymentMethodMutation,
  useDeletePaymentMethodMutation,
  useAddPaymentMutation,
  useRemovePaymentMutation,
  useEditPaymentMutation,
  useApprovePaymentMutation,
  useRejectPaymentMutation,
} = paymentsApi;
