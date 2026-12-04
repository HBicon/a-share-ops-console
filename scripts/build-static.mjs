import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { loadDashboardData } from "../server/data-store.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(projectRoot, "public");

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function sanitizeForPublic(value, stockHome) {
  const replacements = [
    [path.resolve(stockHome), "<大A目录>"],
    [os.homedir(), "<本机>"],
  ].sort((left, right) => right[0].length - left[0].length);

  if (typeof value === "string") {
    return replacements.reduce(
      (output, [absolutePath, replacement]) => output.replaceAll(absolutePath, replacement),
      value,
    );
  }
  if (Array.isArray(value)) return value.map((item) => sanitizeForPublic(item, stockHome));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, sanitizeForPublic(item, stockHome)]),
    );
  }
  return value;
}

export async function buildStaticSite({
  stockHome = process.env.CODEX_STOCK_HOME || path.join(os.homedir(), ".codex", "stock"),
  outputDir = path.join(projectRoot, "site"),
} = {}) {
  const data = sanitizeForPublic(await loadDashboardData(stockHome), stockHome);
  const resolvedOutput = path.resolve(outputDir);
  const dataDir = path.join(resolvedOutput, "data");

  await rm(resolvedOutput, { recursive: true, force: true });
  await cp(publicDir, resolvedOutput, { recursive: true });
  await mkdir(dataDir, { recursive: true });

  const indexPath = path.join(resolvedOutput, "index.html");
  const sourceHtml = await readFile(indexPath, "utf8");
  const staticHtml = sourceHtml.replace(
    /<meta name="data-mode" content="dynamic"\s*\/>/,
    '<meta name="data-mode" content="static" />',
  );
  if (staticHtml === sourceHtml) {
    throw new Error("未能把页面切换为静态发布模式");
  }
  await writeFile(indexPath, staticHtml, "utf8");

  const { records, runs, ...dashboard } = data;
  await Promise.all([
    writeJson(path.join(dataDir, "dashboard.json"), dashboard),
    writeJson(path.join(dataDir, "records.json"), { items: records }),
    writeJson(path.join(dataDir, "runs.json"), { items: runs }),
    writeJson(path.join(dataDir, "quality.json"), {
      quality: data.quality,
      warnings: data.qualityWarnings,
      progress: data.progress,
    }),
    writeJson(path.join(dataDir, "sources.json"), {
      source: data.meta.source,
      sources: data.sources,
    }),
  ]);

  return {
    outputDir: resolvedOutput,
    generatedAt: data.meta.generatedAt,
    records: records.length,
    runs: runs.length,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildStaticSite()
    .then((result) => {
      console.log(
        `静态站点已生成：${result.outputDir}（${result.records} 条记录，${result.runs} 条运行历史）`,
      );
    })
    .catch((error) => {
      console.error(`静态站点生成失败：${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    });
}
