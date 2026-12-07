import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import {
  loadDashboardData,
  loadDashboardSummary,
  redactSensitiveText,
} from "./data-store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const publicRoot = path.join(projectRoot, "public");
const defaultStockHome = path.join(os.homedir(), ".codex", "stock");
const stockHome = path.resolve(process.env.CODEX_STOCK_HOME || defaultStockHome);
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 4321);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  response.end(body);
}

function filterRecords(records, searchParams) {
  const search = String(searchParams.get("search") || "").trim().toLowerCase();
  const queue = String(searchParams.get("queue") || "全部");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(10, Number(searchParams.get("pageSize") || 25)));

  const filtered = records.filter((record) => {
    const queueMatch = queue === "全部" || record.queue === queue;
    const haystack = `${record.code} ${record.name} ${record.industry} ${record.suggestion}`.toLowerCase();
    return queueMatch && (!search || haystack.includes(search));
  });
  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    pagination: {
      page,
      pageSize,
      total: filtered.length,
      pages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    },
  };
}

async function serveStatic(requestPath, response) {
  const relativePath =
    requestPath === "/"
      ? "index.html"
      : requestPath.endsWith("/")
        ? `${requestPath.slice(1)}index.html`
        : requestPath.slice(1);
  const filePath = path.resolve(publicRoot, relativePath);
  if (!filePath.startsWith(`${publicRoot}${path.sep}`) && filePath !== path.join(publicRoot, "index.html")) {
    sendJson(response, 404, { error: "资源不存在" });
    return;
  }
  try {
    const metadata = await stat(filePath);
    if (!metadata.isFile()) throw new Error("not a file");
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
      "Content-Length": body.length,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
    });
    response.end(body);
  } catch {
    sendJson(response, 404, { error: "资源不存在" });
  }
}

export function createAppServer() {
  return createServer(async (request, response) => {
    const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    try {
      if (request.method === "GET" && url.pathname === "/api/health") {
        sendJson(response, 200, {
          ok: true,
          service: "a-share-ops-console",
          readOnly: true,
          source: "big-a-local-artifacts",
          checkedAt: new Date().toISOString(),
        });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/dashboard") {
        sendJson(response, 200, await loadDashboardSummary(stockHome));
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/runs") {
        const data = await loadDashboardData(stockHome);
        sendJson(response, 200, { items: data.runs });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/records") {
        const data = await loadDashboardData(stockHome);
        sendJson(response, 200, filterRecords(data.records, url.searchParams));
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/quality") {
        const data = await loadDashboardData(stockHome);
        sendJson(response, 200, {
          quality: data.quality,
          warnings: data.qualityWarnings,
          progress: data.progress,
        });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/sources") {
        const data = await loadDashboardSummary(stockHome);
        sendJson(response, 200, {
          source: data.meta.source,
          sources: data.sources,
        });
        return;
      }

      if (url.pathname.startsWith("/api/")) {
        sendJson(response, 404, { error: "接口不存在" });
        return;
      }

      if (request.method !== "GET" && request.method !== "HEAD") {
        sendJson(response, 405, { error: "仅支持读取" });
        return;
      }
      await serveStatic(url.pathname, response);
    } catch (error) {
      sendJson(response, 500, {
        error: "服务处理失败",
        detail: redactSensitiveText(error instanceof Error ? error.message : String(error)),
      });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`大A数据哨兵已启动：http://${host}:${port}`);
    console.log(`大A本地产物目录：${stockHome}`);
    console.log("数据边界：只读取大A技能本地产物，不直接连接钉钉。");
  });
}
