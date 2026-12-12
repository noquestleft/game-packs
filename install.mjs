import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = import.meta.dirname;
const assets = path.resolve(root, "../assets");
const games = ["dawnwalker-companion", "gta6-map-data"];
const target = process.argv[2] && path.resolve(process.argv[2]);
if (!target || !fs.existsSync(path.join(target, "noquestleft", "local.mjs")))
  throw Error("Pass the parent directory of a clean noquestleft checkout.");
for (const name of games) {
  if (fs.existsSync(path.join(target, name)))
    throw Error("Existing installation protected: " + name);
}
const revision = fs
  .readFileSync(path.join(root, "ASSETS_REVISION"), "utf8")
  .trim();
if (!/^[0-9a-f]{40}$/.test(revision)) throw Error("Invalid asset revision");
const stage = fs.mkdtempSync(path.join(target, ".nql-install-"));
try {
  for (const [cwd, ref] of [
    [root, "HEAD"],
    [assets, revision],
  ]) {
    const archive = path.join(stage, "snapshot.tar");
    execFileSync(
      "git",
      ["archive", "--format=tar", "-o", archive, ref, ...games],
      { cwd },
    );
    execFileSync("tar", ["-xf", archive, "-C", stage]);
    fs.unlinkSync(archive);
  }
  for (const name of games) {
    if (
      !fs.existsSync(path.join(stage, name, "server.mjs")) ||
      !fs.existsSync(path.join(stage, name, "tiles"))
    )
      throw Error("Incomplete snapshot: " + name);
    fs.copyFileSync(
      path.join(root, "LEAFLET-LICENSE.txt"),
      path.join(stage, name, "LEAFLET-LICENSE.txt"),
    );
  }
  for (const name of games)
    fs.renameSync(path.join(stage, name), path.join(target, name));
  console.log("Ready. Run npm run local from the noquestleft checkout.");
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
