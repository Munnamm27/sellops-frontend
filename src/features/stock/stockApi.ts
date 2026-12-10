import { baseApi } from "../../services/baseApi";
import type { PageMeta } from "../../services/types";

/** One variant's stock. `uuid` is the variant's. */
export type StockItem = {
  uuid: string;
  name: string;
  sku: string | null;
  product_name: string;
  image_url: string | null;
  stock_quantity: number;
  reserved_quantity: number;
  available: number;
  low_stock_threshold: number;
  is_low: boolean;
};

export type Movement = {
  uuid: string;
  product_name: string;
  variant_name: string;
  type: string;
  quantity: number;
  balance_after: number;
  note: string | null;
  created_by: string | null;
  created_at: string;
};

export type AdjustmentType = "restock" | "damage" | "adjustment";

type Page<Item> = { items: Item[]; meta: PageMeta };

export const stockApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getStock: build.query<Page<StockItem>, { page: number; limit: number; search?: string; low_only?: boolean }>({
      query: (params) => ({ url: "/stock", params }),
      providesTags: ["Stock"],
    }),
    getMovements: build.query<Page<Movement>, { page: number; limit: number; variant_uuid?: string }>({
      query: (params) => ({ url: "/stock/movements", params }),
      providesTags: ["Stock"],
    }),
    adjustStock: build.mutation<StockItem, { variant_uuid: string; type: AdjustmentType; quantity: number; note: string | null }>({
      query: (body) => ({ url: "/stock/movements", method: "POST", body }),
      invalidatesTags: ["Stock", "Product"],
    }),
    setLowStockThreshold: build.mutation<StockItem, { uuid: string; low_stock_threshold: number }>({
      query: ({ uuid, ...body }) => ({ url: `/stock/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["Stock"],
    }),
  }),
});

export const { useGetStockQuery, useGetMovementsQuery, useAdjustStockMutation, useSetLowStockThresholdMutation } = stockApi;
