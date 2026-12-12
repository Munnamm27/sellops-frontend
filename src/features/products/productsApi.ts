import { baseApi } from "../../services/baseApi";
import type { PageMeta } from "../../services/types";

/** Money and percentages arrive as strings, so no precision is lost. */
export type Variant = {
  uuid: string;
  name: string;
  sku: string | null;
  price: string;
  discount_percent: string;
  discounted_price: string;
  cost_price: string | null;
  stock_quantity: number;
  reserved_quantity: number;
};

export type Product = {
  uuid: string;
  name: string;
  description: string | null;
  /** temporary link to the stored picture */
  image_url: string | null;
  is_active: boolean;
  category: { uuid: string; name: string } | null;
  subcategory: { uuid: string; name: string } | null;
  variants: Variant[];
};

export type VariantInput = {
  name: string;
  sku: string | null;
  price: string;
  discount_percent: string;
  cost_price: string | null;
  /** opening stock; only used when the variant is created */
  stock_quantity?: number;
};

export type ProductInput = {
  name: string;
  description: string | null;
  is_active: boolean;
  category_uuid?: string | null;
  subcategory_uuid?: string | null;
};

type ListParams = { page: number; limit: number; search?: string; category_uuid?: string };

export const productsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProducts: build.query<{ items: Product[]; meta: PageMeta }, ListParams>({
      query: (params) => ({ url: "/products", params }),
      providesTags: ["Product"],
    }),
    getProduct: build.query<Product, string>({ query: (uuid) => `/products/${uuid}`, providesTags: ["Product"] }),
    createProduct: build.mutation<Product, ProductInput & { variants: VariantInput[] }>({
      query: (body) => ({ url: "/products", method: "POST", body }),
      invalidatesTags: ["Product", "Stock"],
    }),
    updateProduct: build.mutation<Product, ProductInput & { uuid: string }>({
      query: ({ uuid, ...body }) => ({ url: `/products/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["Product", "Stock"],
    }),
    deleteProduct: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/products/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Product", "Stock"],
    }),
    uploadProductImage: build.mutation<Product, { uuid: string; file: File }>({
      query: ({ uuid, file }) => {
        const body = new FormData();
        body.append("file", file);
        return { url: `/products/${uuid}/image`, method: "PUT", body };
      },
      invalidatesTags: ["Product", "Stock"],
    }),
    removeProductImage: build.mutation<Product, string>({
      query: (uuid) => ({ url: `/products/${uuid}/image`, method: "DELETE" }),
      invalidatesTags: ["Product", "Stock"],
    }),
    createVariant: build.mutation<Product, VariantInput & { product: string }>({
      query: ({ product, ...body }) => ({ url: `/products/${product}/variants`, method: "POST", body }),
      invalidatesTags: ["Product", "Stock"],
    }),
    updateVariant: build.mutation<Product, VariantInput & { product: string; uuid: string }>({
      query: ({ product, uuid, ...body }) => ({ url: `/products/${product}/variants/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["Product", "Stock"],
    }),
    deleteVariant: build.mutation<Product, { product: string; uuid: string }>({
      query: ({ product, uuid }) => ({ url: `/products/${product}/variants/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Product", "Stock"],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useUploadProductImageMutation,
  useRemoveProductImageMutation,
  useCreateVariantMutation,
  useUpdateVariantMutation,
  useDeleteVariantMutation,
} = productsApi;
