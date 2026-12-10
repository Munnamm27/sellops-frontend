/** Shape of `meta` in the backend's paginated responses. */
export type PageMeta = {
  totalItems: number;
  itemCount: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
};
