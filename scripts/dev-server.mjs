import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = normalize(join(fileURLToPath(new URL(".", import.meta.url)), ".."));
const preferredPort = Number.parseInt(process.env.PORT || "5173");
const host = process.env.HOST || "127.0.0.1";

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp"
};

function resolveRequestPath(url = "/") {
  const pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const absolutePath = normalize(join(root, requested));
  return relative(root, absolutePath).startsWith("..") ? null : absolutePath;
}

function createStaticServer() {
  return createServer((request, response) => {
    const filePath = resolveRequestPath(request.url);
    if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": mimeTypes[extname(filePath).toLowerCase()] || "application/octet-stream"
    });
    createReadStream(filePath).pipe(response);
  });
}

async function isGalaxyTarotRunning(port) {
  try {
    const response = await fetch(`http://${host}:${port}/`, {
      signal: AbortSignal.timeout(800)
    });
    const html = await response.text();
    return response.ok && html.includes("<title>Galaxy Tarot");
  } catch {
    return false;
  }
}

async function start() {
  if (await isGalaxyTarotRunning(preferredPort)) {
    console.log(`Galaxy Tarot is already running at http://${host}:${preferredPort}`);
    return;
  }

  let port = preferredPort;
  while (port < preferredPort + 20) {
    const server = createStaticServer();
    const result = await new Promise((resolve) => {
      server.once("error", (error) => resolve({ error }));
      server.listen(port, host, () => resolve({ server }));
    });

    if (result.server) {
      console.log(`Galaxy Tarot running at http://${host}:${port}`);
      return;
    }

    if (result.error?.code !== "EADDRINUSE") {
      throw result.error;
    }
    port += 1;
  }

  throw new Error(`No available port found from ${preferredPort} to ${preferredPort + 19}.`);
}

start().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
