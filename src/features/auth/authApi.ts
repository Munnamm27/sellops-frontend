import { baseApi } from "../../services/baseApi";
import type { Tokens } from "./authSlice";

type NamedRef = { uuid: string; name: string };

export type Me = {
  uuid: string;
  name: string;
  email: string | null;
  phone: string | null;
  is_superadmin: boolean;
  organization: NamedRef | null;
  role: NamedRef | null;
  permissions: string[];
};

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<Tokens, { identifier: string; password: string }>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    logout: build.mutation<unknown, { refresh_token: string }>({
      query: (body) => ({ url: "/auth/logout", method: "POST", body }),
    }),
    changePassword: build.mutation<unknown, { old_password: string; new_password: string }>({
      query: (body) => ({ url: "/auth/change-password", method: "POST", body }),
    }),
    getMe: build.query<Me, void>({ query: () => "/auth/me", providesTags: ["Me"] }),
  }),
});

export const { useLoginMutation, useLogoutMutation, useGetMeQuery, useChangePasswordMutation } = authApi;
