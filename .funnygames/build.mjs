import {
  cp,
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import {
  releaseContext,
  prepareProject,
  prepareKeyScript,
  webPreset,
  adaptHtml,
} from "./build-lib.mjs";

import { exportWeb } from "./godot.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceRoot = path.join(root, ".");
const context = releaseContext(process.env);
const godot = process.env.GODOT_BIN;
if (!godot || !path.isAbsolute(godot))
  throw new Error(
    "GODOT_BIN must be an absolute Godot 3.6.2 editor path with matching installed templates",
  );
const version = execFileSync(godot, ["--version"], { encoding: "utf8" });
if (!/^3\.6\.2\.stable\./m.test(version))
  throw new Error(`Expected Godot 3.6.2 stable, got ${version.trim()}`);
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
if (context.releaseId && !context.releaseId.startsWith(`${sha}-`))
  throw new Error(
    "GAME_RELEASE_ID SHA must match the checked-out source revision",
  );
const finalOutput = path.join(root, "dist");
const scratch = await mkdtemp(path.join(tmpdir(), "funnygames-tiny-crate-"));
const staged = path.join(scratch, "project");
const output = path.join(scratch, "output");
try {
  await cp(sourceRoot, staged, {
    recursive: true,
    filter: (source) =>
      ![
        ".git",
        ".import",
        ".godot",
        ".funnygames",
        "dist",
        "export",
        "Exports",
        "android",
        "linux",
        ".github",
      ].includes(path.basename(source)),
  });
  await writeFile(
    path.join(staged, "project.godot"),
    prepareProject(await readFile(path.join(staged, "project.godot"), "utf8")),
  );
  await writeFile(path.join(staged, "export_presets.cfg"), webPreset);
  const keyScriptPath = path.join(staged, "src/menu/options/Key.gd");
  await writeFile(
    keyScriptPath,
    prepareKeyScript(await readFile(keyScriptPath, "utf8")),
  );

  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await rm(finalOutput, { recursive: true, force: true });
  exportWeb(godot, staged, output, scratch);
  for (const name of ["index.html", "index.js", "index.wasm", "index.pck"])
    await readFile(path.join(output, name));
  const files = await readdir(output);
  if (files.some((name) => /service|worker|offline|manifest/i.test(name)))
    throw new Error("Unexpected service worker/thread/PWA output");
  const html = await readFile(path.join(output, "index.html"), "utf8");
  if (/serviceWorker|service_worker|pthread/.test(html))
    throw new Error("Unexpected service worker or threaded shell");
  await writeFile(path.join(output, "index.html"), adaptHtml(html, context));
  await cp(
    path.join(root, ".funnygames/licenses"),
    path.join(output, "licenses"),
    { recursive: true },
  );
  await cp(
    path.join(root, "UNLICENSE"),
    path.join(output, "licenses/PROJECT-UNLICENSE.txt"),
  );
  await cp(
    path.join(root, "readme.md"),
    path.join(output, "licenses/PROJECT-README.md"),
  );
  await cp(
    path.join(root, "src/menu/StartMenu.tscn"),
    path.join(output, "licenses/PROJECT-AND-ASSET-CREDITS.txt"),
  );
  const origin = execFileSync("git", ["remote", "get-url", "origin"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  const repo = origin
    .replace(/^git@github.com:/, "https://github.com/")
    .replace(/\.git$/, "");
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))
    throw new Error("Expected a public GitHub source repository");
  await writeFile(
    path.join(output, "licenses/SOURCE.txt"),
    `Tiny Crate\nExact corresponding source revision: ${repo}/tree/${sha}\nComplete source archive: ${repo}/archive/${sha}.tar.gz\nBuild adapter: .funnygames/build.mjs\nBuild instructions: ${repo}/blob/${sha}/.funnygames/README.md\nEngine: Godot 3.6.2 stable (regular single-thread HTML5, GLES2)\n`,
  );
  const licenseFiles = (await readdir(path.join(output, "licenses"))).sort();
  await writeFile(
    path.join(output, "licenses.html"),
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tiny Crate — Licenses and source</title><style>body{max-width:56rem;margin:3rem auto;padding:0 1rem;font:18px/1.5 system-ui}a{color:#1260a0}</style><h1>Tiny Crate</h1><p>Project, asset, and Godot Engine notices are preserved below. Exact source revision and build instructions are in SOURCE.txt.</p><ul>${licenseFiles.map((name) => `<li><a href="licenses/${name}">${name}</a></li>`).join("")}</ul><p><a href="index.html">Return to game</a></p></html>`,
  );
  await rename(output, finalOutput);
  console.log(`Built tiny-crate at ${context.basePath}: ${files.join(", ")}`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
