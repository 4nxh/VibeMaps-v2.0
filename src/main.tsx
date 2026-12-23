import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource-variable/inter";
import "@fontsource/source-code-pro/latin-600.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
