import { baseApi } from "../../services/baseApi";

export type Role = { uuid: string; name: string; description: string | null; is_system: boolean; permissions: string[] };
export type Permission = { code: string; module: string; description: string };

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRoles: build.query<Role[], void>({ query: () => "/roles", providesTags: ["Role"] }),
    getPermissions: build.query<Permission[], void>({ query: () => "/permissions" }),
    setRolePermissions: build.mutation<Role, { uuid: string; permissions: string[] }>({
      query: ({ uuid, permissions }) => ({ url: `/roles/${uuid}/permissions`, method: "PUT", body: { permissions } }),
      // my own role may have changed, so reload my permissions too
      invalidatesTags: ["Role", "Me"],
    }),
    getUserCount: build.query<number, void>({
      query: () => "/users?limit=1",
      transformResponse: (response: { meta: { totalItems: number } }) => response.meta.totalItems,
    }),
  }),
});

export const { useGetRolesQuery, useGetPermissionsQuery, useSetRolePermissionsMutation, useGetUserCountQuery } = rolesApi;
