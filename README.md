# sellops-frontend

React, TypeScript, Vite, Tailwind CSS 4, Redux Toolkit and RTK Query.

```bash
npm install
cp .env.example .env     # backend URL
npm run dev              # http://localhost:5173
npm run build            # type check and production build
```

Or with Docker: set the public `VITE_API_URL` and `VITE_AI_GATEWAY_URL` in `.env`, then `docker compose up -d --build` (nginx on port 5002). The URLs are baked in at build time: rebuild after changing them.

## Layout

```
src/app/             Redux store
src/services/        RTK Query (baseApi + one file per feature)
src/components/ui/   reusable components, import from "components/ui"
src/pages/           screens (currently a showcase of every component)
```

Colors are defined once in `src/index.css`; use `bg-navy`, `text-ink`, `border-line` instead of hex codes. Dark mode swaps those values in the same file, so use `bg-card` (not `bg-white`) and `text-heading` for titles.
