import { initNavbar } from "./navbar.js";
import { renderToolGrid } from "./home.js";
import { initBase64Demo } from "./base64-demo.js";

initNavbar();
renderToolGrid();
initBase64Demo();
document.getElementById("year").textContent = new Date().getFullYear();
