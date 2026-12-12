import { baseApi } from "../../services/baseApi";

/** Public: the customer's payment page, no sign-in. `link` is the signed token from the payment link. */
export type CheckoutSummary = {
  shop: string;
  order_number: string;
  amount: string;
  /** why it cannot be paid online, if it cannot */
  closed: string | null;
  waiting_for_approval: boolean;
};

export type CheckoutStarted = { amount: string; payment_id: string; redirect_url: string | null };
export type CheckoutDone = { order_number: string; amount: string; transaction_id: string };

export const checkoutApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCheckout: build.query<CheckoutSummary, string>({
      query: (link) => `/checkout/${link}`,
    }),
    startCheckout: build.mutation<CheckoutStarted, string>({
      query: (link) => ({ url: `/checkout/${link}/start`, method: "POST" }),
    }),
    finishCheckout: build.mutation<CheckoutDone, { payment_id: string; phone: string }>({
      query: (body) => ({ url: "/checkout/finish", method: "POST", body }),
    }),
  }),
});

export const { useGetCheckoutQuery, useStartCheckoutMutation, useFinishCheckoutMutation } = checkoutApi;
