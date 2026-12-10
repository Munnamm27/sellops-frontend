import { baseApi } from "../../services/baseApi";

export type Subcategory = { uuid: string; name: string; description: string | null };
export type Category = Subcategory & { subcategories: Subcategory[] };

type Input = { name: string; description: string | null };

export const categoriesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCategories: build.query<Category[], void>({ query: () => "/categories", providesTags: ["Category"] }),
    createCategory: build.mutation<Category, Input>({
      query: (body) => ({ url: "/categories", method: "POST", body }),
      invalidatesTags: ["Category"],
    }),
    updateCategory: build.mutation<Category, Input & { uuid: string }>({
      query: ({ uuid, ...body }) => ({ url: `/categories/${uuid}`, method: "PATCH", body }),
      // products show category names
      invalidatesTags: ["Category", "Product"],
    }),
    deleteCategory: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/categories/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Category"],
    }),
    createSubcategory: build.mutation<Subcategory, Input & { category_uuid: string }>({
      query: (body) => ({ url: "/subcategories", method: "POST", body }),
      invalidatesTags: ["Category"],
    }),
    updateSubcategory: build.mutation<Subcategory, Input & { uuid: string }>({
      query: ({ uuid, ...body }) => ({ url: `/subcategories/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["Category", "Product"],
    }),
    deleteSubcategory: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/subcategories/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Category"],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useCreateSubcategoryMutation,
  useUpdateSubcategoryMutation,
  useDeleteSubcategoryMutation,
} = categoriesApi;
