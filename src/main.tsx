import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { store } from "./app/store";
import "./index.css";
import { ComponentShowcase } from "./pages/ComponentShowcase";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <ComponentShowcase />
    </Provider>
  </StrictMode>,
);
