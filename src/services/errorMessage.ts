/** Readable text from a failed request. FastAPI puts it in `detail`. */
export function errorMessage(error: unknown): string {
  const { status, data } = (error ?? {}) as { status?: unknown; data?: { detail?: unknown } };
  if (status === "FETCH_ERROR") return "Cannot reach the server. Check that the backend is running.";
  // validation errors arrive as a list, one entry per bad field
  if (Array.isArray(data?.detail)) {
    return data.detail.map(({ loc, msg }: { loc: string[]; msg: string }) => `${loc.at(-1)}: ${msg}`).join(". ");
  }
  return typeof data?.detail === "string" ? data.detail : "Something went wrong. Please try again.";
}
