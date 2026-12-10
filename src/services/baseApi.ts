import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/** Each feature adds its endpoints with baseApi.injectEndpoints(). */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1" }),
  endpoints: () => ({}),
});
