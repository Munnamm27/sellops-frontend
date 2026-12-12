import { baseApi } from "../../services/baseApi";
import type { PageMeta } from "../../services/types";

export type OrderStatus = "placed" | "confirmed" | "send_to_delivery" | "delivered" | "cancelled";

export type PaymentStatus = "unpaid" | "partial" | "paid";

export type Payment = {
  uuid: string;
  method_uuid: string;
  method_name: string;
  amount: string;
  transaction_id: string | null;
  phone: string | null;
  note: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  created_by: string;
  created_at: string;
};

export type Order = {
  uuid: string;
  customer_name: string;
  customer_phone: string;
  district: string;
  thana: string;
  address: string;
  note: string | null;
  status: OrderStatus;
  next_statuses: OrderStatus[];
  subtotal: string;
  delivery_charge: string;
  total: string;
  /** a calendar date, YYYY-MM-DD: 3 days after the order in Dhaka, 5 elsewhere */
  estimated_delivery_date: string;
  items: Array<{ uuid: string; product_name: string; variant_name: string; unit_price: string; quantity: number; line_total: string }>;
  paid: string;
  /** recorded, waiting for approval */
  pending: string;
  due: string;
  payment_status: PaymentStatus;
  payments: Payment[];
  created_by: string;
  /** placed by the Messenger AI agent */
  by_ai: boolean;
  created_at: string;
};

export type OrderInput = {
  customer_name: string;
  customer_phone: string;
  district: string;
  thana: string;
  address: string;
  note: string | null;
  items: Array<{ variant_uuid: string; quantity: number }>;
};

export type DeliveryCharges = {
  default_charge: string | null;
  districts: Array<{ district: string; charge: string | null }>;
};

/** needs_approval: has a payment waiting for approval; to_collect: delivered, money not yet recorded */
export type PaymentQueue = "needs_approval" | "to_collect";

/** orders placed in the period; revenue leaves cancelled ones out */
export type OrderStats = { orders: number; revenue: string; by_status: Record<OrderStatus, number> };

type ListParams = { page: number; limit: number; search?: string; status?: OrderStatus; payment?: PaymentQueue };

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getOrders: build.query<{ items: Order[]; meta: PageMeta }, ListParams>({
      query: (params) => ({ url: "/orders", params }),
      providesTags: ["Order"],
    }),
    // date_from included, date_to not; ISO times with a zone
    getOrderStats: build.query<OrderStats, { date_from: string; date_to: string }>({
      query: (params) => ({ url: "/orders/stats", params }),
      providesTags: ["Order"],
    }),
    getOrder: build.query<Order, string>({ query: (uuid) => `/orders/${uuid}`, providesTags: ["Order"] }),
    createOrder: build.mutation<Order, OrderInput>({
      query: (body) => ({ url: "/orders", method: "POST", body }),
      invalidatesTags: ["Order", "Stock", "Product"],
    }),
    setOrderStatus: build.mutation<Order, { uuid: string; action: string }>({
      query: ({ uuid, action }) => ({ url: `/orders/${uuid}/${action}`, method: "POST" }),
      invalidatesTags: ["Order", "Stock", "Product"],
    }),
    getDeliveryCharges: build.query<DeliveryCharges, void>({
      query: () => "/delivery-charges",
      providesTags: ["DeliveryCharge"],
    }),
    setDeliveryCharges: build.mutation<DeliveryCharges, Record<string, string | null>>({
      query: (charges) => ({ url: "/delivery-charges", method: "PUT", body: { charges } }),
      invalidatesTags: ["DeliveryCharge"],
    }),
  }),
});

export const {
  useGetOrdersQuery,
  useGetOrderQuery,
  useGetOrderStatsQuery,
  useCreateOrderMutation,
  useSetOrderStatusMutation,
  useGetDeliveryChargesQuery,
  useSetDeliveryChargesMutation,
} = ordersApi;
