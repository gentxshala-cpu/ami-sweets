// Puts code, fonts, logo and photo into one file that also opens offline.
import fs from "node:fs";
const data = (f, type) => `data:${type};base64,${fs.readFileSync("assets/" + f).toString("base64")}`;
const js = fs.readFileSync("dist/app.js", "utf8").replaceAll("</script", "<\\/script")
  .replaceAll("%LOGOW%", data("ami-sweets-white-pinkheart.svg", "image/svg+xml")).replaceAll("%LOGO%", data("ami-sweets-brown-pinkheart.svg", "image/svg+xml")).replaceAll("%CAKE%", data("photo.jpg", "image/jpeg"));
const html = fs.readFileSync("src/page.html", "utf8").replace(/%([\w-]+)%/g, (m, f) => fs.existsSync(`assets/${f}.woff2`) ? data(f + ".woff2", "font/woff2") : m).replace("/*APP*/", () => js);
fs.writeFileSync("index.html", html);
