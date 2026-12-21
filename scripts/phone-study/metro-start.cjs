const path = require("path"),
  fs = require("fs"),
  esbuild = require("esbuild");
const repo = path.resolve(process.argv[2]);
const head = require("node:child_process")
  .execFileSync("git", ["-C", repo, "rev-parse", "HEAD"], { encoding: "utf8" })
  .trim();
if (head !== "8bb64d52c5d614a11ab25d5071c25181a7345d96")
  throw Error("Use MetroWeb 8bb64d52");
fs.mkdirSync("quality-results/rearrange", { recursive: true });
const pkg = repo + "/packages/metroweb/",
  web = repo + "/apps/web/src/";
const opts = {
  bundle: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  nodePaths: [path.resolve("node_modules")],
  alias: { metroweb: pkg + "src/index.ts" },
};
const code = esbuild.buildSync({
  ...opts,
  stdin: {
    contents: `import {createRoot} from 'react-dom/client';import {StartScreen} from '${web}start/StartScreen.tsx';import {themeVariables} from 'metroweb';createRoot(document.getElementById('root')).render(<div className="screen" data-theme="dark" style={{...themeVariables("dark",5),width:480,height:800,"--tray-height":"32px","--nav-height":"0px"}}><div className="system-tray"><span>▂▃▅</span><span>9:41</span></div><StartScreen active onLaunch={()=>{}}/></div>)`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
}).outputFiles[0].text;
const css = esbuild.buildSync({
  ...opts,
  stdin: {
    contents: `@import "${pkg}styles/index.css";@import "${web}index.css";`,
    resolveDir: process.cwd(),
    loader: "css",
  },
  loader: { ".woff2": "dataurl", ".svg": "dataurl" },
}).outputFiles[0].text;
fs.writeFileSync(
  "quality-results/rearrange/metro.html",
  "<!doctype html><meta charset=utf-8><style>" +
    css +
    "</style><div id=root></div><script>" +
    code.replaceAll("</script", "<\\/script") +
    "</script>",
);
