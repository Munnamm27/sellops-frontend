import {
  createApi,
  fetchBaseQuery,
  type BaseQueryApi,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { RootState } from "../app/store";
import { signedIn, signedOut, type Tokens } from "../features/auth/authSlice";

const rawQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1",
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.tokens?.access_token;
    if (token) headers.set("authorization", `Bearer ${token}`);
    return headers;
  },
});

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(api: BaseQueryApi): Promise<boolean> {
  const refresh_token = (api.getState() as RootState).auth.tokens?.refresh_token;
  if (!refresh_token) return false;

  const { data, error } = await rawQuery({ url: "/auth/refresh", method: "POST", body: { refresh_token } }, api, {});
  if (data) api.dispatch(signedIn(data as Tokens));
  // a network or server error is not a reason to sign the user out
  else if (error?.status === 401) api.dispatch(signedOut());
  return Boolean(data);
}

/** Gets a new access token when the old one expires, then repeats the request. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawQuery(args, api, extra);
  const url = typeof args === "string" ? args : args.url;
  if (result.error?.status !== 401 || url === "/auth/login") return result;

  // requests that fail together share one refresh, because each refresh token works only once
  refreshing ??= refreshTokens(api).finally(() => (refreshing = null));
  return (await refreshing) ? rawQuery(args, api, extra) : result;
};

/** Each feature adds its endpoints with baseApi.injectEndpoints(). */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [
    "Me",
    "Role",
    "User",
    "Organization",
    "Category",
    "Product",
    "Stock",
    "Order",
    "DeliveryCharge",
    "PaymentMethod",
    "FacebookPage",
    "Conversation",
    "BotPrompt",
    "Faq",
  ],
  endpoints: () => ({}),
});
