import React from "react";
import ReactDOM from "react-dom/client";
import { MotionConfig } from "framer-motion";
import App from "./App.tsx";
import { AppProvider } from "./store/AppContext";
import { OrvenContextMenuProvider } from "./components/ui/OrvenUI";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <OrvenContextMenuProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </OrvenContextMenuProvider>
    </MotionConfig>
  </React.StrictMode>
);
