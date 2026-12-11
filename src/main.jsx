import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { imagen } from "./club.js";
import "@club/colores.css";
import "./estilos/base.css";

const pestana = imagen("pestana");
if (pestana) document.head.append(Object.assign(document.createElement("link"), { rel: "icon", href: pestana }));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
