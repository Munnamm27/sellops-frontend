import { baseApi } from "../../services/baseApi";
import type { PageMeta } from "../../services/types";
import type { UserInput } from "../users/usersApi";

export type Organization = {
  uuid: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
};

export type OrganizationInput = { name?: string; email?: string; phone?: string; address?: string; logo_url?: string; is_active?: boolean };

export const organizationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMyOrganization: build.query<Organization, void>({ query: () => "/organizations/me", providesTags: ["Organization"] }),
    updateMyOrganization: build.mutation<Organization, OrganizationInput>({
      query: (body) => ({ url: "/organizations/me", method: "PATCH", body }),
      invalidatesTags: ["Organization", "Me"],
    }),
    // everything below is for the superadmin
    getOrganizations: build.query<{ items: Organization[]; meta: PageMeta }, { page: number; limit: number }>({
      query: (params) => ({ url: "/organizations", params }),
      providesTags: ["Organization"],
    }),
    getOrganization: build.query<Organization, string>({ query: (uuid) => `/organizations/${uuid}`, providesTags: ["Organization"] }),
    createOrganization: build.mutation<Organization, OrganizationInput & { owner: UserInput }>({
      query: (body) => ({ url: "/organizations", method: "POST", body }),
      invalidatesTags: ["Organization"],
    }),
    updateOrganization: build.mutation<Organization, OrganizationInput & { uuid: string }>({
      query: ({ uuid, ...body }) => ({ url: `/organizations/${uuid}`, method: "PATCH", body }),
      invalidatesTags: ["Organization"],
    }),
    deleteOrganization: build.mutation<unknown, string>({
      query: (uuid) => ({ url: `/organizations/${uuid}`, method: "DELETE" }),
      invalidatesTags: ["Organization"],
    }),
  }),
});

export const {
  useGetMyOrganizationQuery,
  useUpdateMyOrganizationMutation,
  useGetOrganizationsQuery,
  useGetOrganizationQuery,
  useCreateOrganizationMutation,
  useUpdateOrganizationMutation,
  useDeleteOrganizationMutation,
} = organizationsApi;
