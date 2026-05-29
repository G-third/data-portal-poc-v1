import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import "./index.css";
import { CurrentPcomProvider } from "./hooks/useCurrentPcom";
import { applyStoredThemeOnLoad } from "./hooks/useTheme";
import { router } from "./router";

// Apply the stored theme synchronously before mount to avoid a flash of light.
applyStoredThemeOnLoad();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CurrentPcomProvider>
      <RouterProvider router={router} />
    </CurrentPcomProvider>
  </StrictMode>,
);
