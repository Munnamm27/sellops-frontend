import { baseApi } from "../../services/baseApi";
import type { PageMeta } from "../../services/types";

export type User = {
  uuid: string;
  name: string;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  role: { uuid: string; name: string } | null;
  last_login_at: string | null;
};

export type UserInput = { name?: string; email?: string; phone?: string; password?: string; role_uuid?: string; is_active?: boolean };

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getUsers: build.query<{ items: User[]; meta: PageMeta }, { page: number; limit: number }>({
      query: (params) => ({ url: "/users", params }),
      providesTags: ["User"],
    }),
    getUser: build.query<User, string>({ query: (uuid) => `/users/${uuid}`, providesTags: ["User"] }),
    createUser: build.mutation<User, UserInput>({
      query: (body) => ({ url: "/users", method: "POST", body }),
      invalidatesTags: ["User"],
    }),
    updateUser: build.mutation<User, UserInput & { uuid: string }>({
      query: ({ uuid, ...body }) => ({ url: `/users/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["User", "Me"],
    }),
    deleteUser: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/users/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const { useGetUsersQuery, useGetUserQuery, useCreateUserMutation, useUpdateUserMutation, useDeleteUserMutation } = usersApi;
