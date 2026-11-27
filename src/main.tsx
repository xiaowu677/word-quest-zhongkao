import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import { AppProvider } from "./lib/app-state";
import "./styles.css";

let updateServiceWorker:
  | ((reloadPage?: boolean) => Promise<void>)
  | undefined;

function showPwaToast(message: string, action?: () => void) {
  const toast = document.createElement("div");
  toast.className = "update-toast";
  const label = document.createElement("span");
  label.textContent = message;
  toast.append(label);
  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "立即更新";
    button.addEventListener("click", action);
    toast.append(button);
  }
  document.body.append(toast);
  if (!action) {
    window.setTimeout(() => toast.remove(), 3500);
  }
}

updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    showPwaToast("新版本已准备好", () => {
      void updateServiceWorker?.(true);
    });
  },
  onOfflineReady() {
    showPwaToast("应用已可离线，语音包正单独下载");
  }
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AppProvider>
        <App />
      </AppProvider>
    </HashRouter>
  </React.StrictMode>
);
