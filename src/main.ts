import { GameApp } from "./app.ts";
import { element } from "./ui/interface.ts";
import "./ui/styles.css";

new GameApp(element(document, "#app"));
