import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
// Quill sẽ được tải trực tiếp trong các component khi cần

createRoot(document.getElementById("root")!).render(<App />);
