import http from "node:http";
import fs from "node:fs";
http
  .createServer((req, res) => {
    const url = req.url.split("?")[0];
    const file = ["/", "/random", "/random/"].includes(url)
      ? "/index.html"
      : url;
    if (!/^\/[\w.-]+$/.test(file) || !fs.existsSync("public" + file)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        js: "text/javascript",
        css: "text/css",
        png: "image/png",
        woff2: "font/woff2",
        ico: "image/x-icon",
      }[file.split(".").pop()],
    );
    fs.createReadStream("public" + file).pipe(res);
  })
  .listen(8176, "127.0.0.1");
