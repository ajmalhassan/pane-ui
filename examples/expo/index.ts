import { createElement } from "react";
import { registerRootComponent } from "expo";
import { getHomeHost } from "./HomeHost";
import { Home } from "./Home";
import App from "./App";

const host = getHomeHost();
registerRootComponent(host ? () => createElement(Home, { host }) : App);
