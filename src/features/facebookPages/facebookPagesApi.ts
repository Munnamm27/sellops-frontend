import { baseApi } from "../../services/baseApi";

export type FacebookPage = {
  uuid: string;
  page_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
};

export const facebookPagesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFacebookPages: build.query<FacebookPage[], void>({
      query: () => "/facebook-pages",
      providesTags: ["FacebookPage"],
    }),
  }),
});

export const { useGetFacebookPagesQuery } = facebookPagesApi;
