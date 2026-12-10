import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Tokens = { access_token: string; refresh_token: string };

const KEY = "sellops.tokens";

function load(): Tokens | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

// shortcut: tokens live in localStorage, so an XSS bug could read them; move the refresh token to an httpOnly cookie before going online
const authSlice = createSlice({
  name: "auth",
  initialState: { tokens: load() },
  reducers: {
    signedIn(state, { payload }: PayloadAction<Tokens>) {
      state.tokens = payload;
      localStorage.setItem(KEY, JSON.stringify(payload));
    },
    signedOut(state) {
      state.tokens = null;
      localStorage.removeItem(KEY);
    },
  },
});

export const { signedIn, signedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;
