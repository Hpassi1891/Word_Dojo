// Joins src/ files into ONE self-contained HTML: node build.js
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "src");
const files = [...fs.readdirSync(src).filter(f => /^0.*\.js$/.test(f)).sort(),
  ...fs.readdirSync(path.join(src, "data")).filter(f => f.endsWith(".js")).sort().map(f => "data/" + f),
  ...fs.readdirSync(src).filter(f => /^9.*\.js$/.test(f)).sort()];
const js = files.map(f => "/* ---- " + f + " ---- */\n" + fs.readFileSync(path.join(src, f), "utf8")).join("\n").replace(/<\/script/gi, "<\\/script");
const html = fs.readFileSync(path.join(src, "template.html"), "utf8").replace("/*@@JS@@*/", () => js);
fs.writeFileSync(path.join(__dirname, "word-dojo.html"), html, "utf8");
fs.writeFileSync(path.join(__dirname, "index.html"), html, "utf8");
new Function(js); // syntax check
console.log("built word-dojo.html", (html.length / 1024).toFixed(0) + " KB", files.length + " script files");
