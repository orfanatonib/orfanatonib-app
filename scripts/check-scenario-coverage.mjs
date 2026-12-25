#!/usr/bin/env node
/**
 * Gate de cobertura de cenários: cada ID das matrizes (`e2e/scenarios/*.json`,
 * geradas dos planos por feature) precisa ter um teste cujo título comece com
 * `[<id>#caso]` ou `[<id>]` (Playwright em `e2e/live`, Vitest em `src`, Jest na API).
 *
 *   node scripts/check-scenario-coverage.mjs                 # relatório + falha em ID desconhecido
 *   node scripts/check-scenario-coverage.mjs --unit=team     # exige 100% da unidade
 *   node scripts/check-scenario-coverage.mjs --strict        # exige 100% de todas
 *   node scripts/check-scenario-coverage.mjs --root=<dir>    # outra raiz de projeto (teste do gate)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const args = new Set(process.argv.slice(2));
// `--root=<dir>` aponta outra raiz de projeto (usado pelo teste do próprio gate, com uma árvore de fixture).
const rootArg = [...args].find((a) => a.startsWith("--root="))?.split("=")[1];
const root = rootArg ? resolve(rootArg) : resolve(new URL("..", import.meta.url).pathname);
const unitArg = [...args].find((a) => a.startsWith("--unit="))?.split("=")[1];
const strict = args.has("--strict");

const scenarioDir = join(root, "e2e/scenarios");
const scenarios = new Map(); // id -> unit
for (const file of readdirSync(scenarioDir).filter((f) => f.endsWith(".json"))) {
  const data = JSON.parse(readFileSync(join(scenarioDir, file), "utf8"));
  for (const id of data.scenarios) scenarios.set(id, data.unit);
}

// Cenários de atomicidade (falha injetada + rollback) são testes de integração da API, escritos no repositório da API.
// No CI do app o repositório irmão não existe: ali esses IDs não são exigidos (só quando a API está ao lado,
// como no desenvolvimento local, onde a conta fecha em 100%).
const API_INTEGRATION_CASE = /#(falha-do-colaborador-sem-efeito-parcial|rollback-de-transacao)$/;
// IDs dispensados só da exigência de cobertura (acima): continuam existindo nas matrizes, então um
// teste do app que os cita NÃO é "ID desconhecido". Sem isto, o CI (sem o repo irmão) apagava os IDs
// da matriz e depois reprovava os próprios testes que os citam (87 falsos desconhecidos).
const skippedIds = new Set();
if (!existsSync(join(root, "../orfanatonib-api/src"))) {
  for (const id of [...scenarios.keys()]) {
    if (API_INTEGRATION_CASE.test(id)) {
      scenarios.delete(id);
      skippedIds.add(id);
    }
  }
  if (skippedIds.size) console.log(`(repositório da API ausente: ${skippedIds.size} cenários de integração da API não são exigidos aqui)\n`);
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (/\.(spec|test)\.tsx?$/.test(name)) acc.push(p);
  }
  return acc;
}

// Só IDs de unidades que TÊM matriz podem ser "inexistentes": títulos de testes de features sem matriz
// (ex.: `shelter-feed.ui#mobile`, `t8.1#aviso`) usam outro esquema de rótulo e não são julgados por este gate.
const matrixPrefixes = new Set([...scenarios.keys()].map((id) => id.split(".")[0]));

const roots = [join(root, "e2e/live"), join(root, "src"), join(root, "../orfanatonib-api/src"), join(root, "../orfanatonib-api/test")];
const covered = new Set();
const unknown = new Set();
const TITLE = /\[([a-z0-9-]+(?:\.[a-z0-9-]+)+(?:#[a-z0-9-]+)?)\]/g;
for (const r of roots) {
  let files = [];
  try { files = walk(r); } catch { continue; }
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(TITLE)) {
      const id = m[1];
      if (scenarios.has(id)) covered.add(id);
      else if (!skippedIds.has(id) && matrixPrefixes.has(id.split(".")[0]) && (/^[a-z-]+\.(get|post|put|patch|delete|s3)\./.test(id) || id.includes("#"))) unknown.add(`${id}  (${f.replace(root, ".")})`);
    }
  }
}

const byUnit = new Map();
for (const [id, unit] of scenarios) {
  const e = byUnit.get(unit) ?? { total: 0, done: 0 };
  e.total += 1;
  if (covered.has(id)) e.done += 1;
  byUnit.set(unit, e);
}
let failed = false;
console.log("unidade".padEnd(30), "cobertos/total");
for (const [unit, e] of [...byUnit].sort()) console.log(unit.padEnd(30), `${e.done}/${e.total}`);
if (unknown.size > 0) {
  failed = true;
  console.error(`\nIDs de teste que não existem em nenhuma matriz (${unknown.size}):\n${[...unknown].join("\n")}`);
}
const required = strict ? [...byUnit.keys()] : unitArg ? [unitArg] : [];
for (const unit of required) {
  const e = byUnit.get(unit);
  if (!e) { failed = true; console.error(`unidade desconhecida: ${unit}`); continue; }
  if (e.done < e.total) {
    failed = true;
    const missing = [...scenarios].filter(([id, u]) => u === unit && !covered.has(id)).map(([id]) => id);
    console.error(`\n${unit}: faltam ${e.total - e.done} cenários\n${missing.slice(0, 40).join("\n")}${missing.length > 40 ? "\n…" : ""}`);
  }
}
process.exit(failed ? 1 : 0);
