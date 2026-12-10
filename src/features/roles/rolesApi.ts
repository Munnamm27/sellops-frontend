import { baseApi } from "../../services/baseApi";

export type Role = { uuid: string; name: string; description: string | null; is_system: boolean; permissions: string[] };
export type Permission = { code: string; module: string; description: string };

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRoles: build.query<Role[], void>({ query: () => "/roles", providesTags: ["Role"] }),
    getRole: build.query<Role, string>({ query: (uuid) => `/roles/${uuid}`, providesTags: ["Role"] }),
    getPermissions: build.query<Permission[], void>({ query: () => "/permissions" }),
    createRole: build.mutation<Role, { name: string; description?: string }>({
      query: (body) => ({ url: "/roles", method: "POST", body }),
      invalidatesTags: ["Role"],
    }),
    updateRole: build.mutation<Role, { uuid: string; name: string; description: string }>({
      query: ({ uuid, ...body }) => ({ url: `/roles/${uuid}`, method: "PATCH", body }),
      // users and the signed-in user show the role's name
      invalidatesTags: ["Role", "User", "Me"],
    }),
    deleteRole: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/roles/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Role"],
    }),
    setRolePermissions: build.mutation<Role, { uuid: string; permissions: string[] }>({
      query: ({ uuid, permissions }) => ({ url: `/roles/${uuid}/permissions`, method: "PUT", body: { permissions } }),
      // my own role may have changed, so reload my permissions too
      invalidatesTags: ["Role", "Me"],
    }),
  }),
});

export const {
  useGetRolesQuery,
  useGetRoleQuery,
  useGetPermissionsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useSetRolePermissionsMutation,
} = rolesApi;
