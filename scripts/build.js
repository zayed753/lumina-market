const { spawn } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const path = require("node:path");

const tsconfigPath = path.join(process.cwd(), "tsconfig.json");
const originalTsconfig = readFileSync(tsconfigPath, "utf8");
let restoredTsconfig = false;

function restoreTsconfig() {
  if (restoredTsconfig) {
    return;
  }

  writeFileSync(tsconfigPath, originalTsconfig, "utf8");
  restoredTsconfig = true;
}

const command =
  process.platform === "win32" ? process.env.ComSpec || "cmd.exe" : "npx";
const args =
  process.platform === "win32"
    ? ["/d", "/s", "/c", "npx next build --webpack"]
    : ["next", "build", "--webpack"];

const child = spawn(command, args, {
  stdio: "inherit",
  shell: false,
  env: { ...process.env },
});

child.on("exit", (code) => {
  restoreTsconfig();
  process.exit(code ?? 1);
});

child.on("error", (error) => {
  restoreTsconfig();
  console.error(error);
  process.exit(1);
});

process.on("SIGINT", () => {
  restoreTsconfig();
  process.exit(130);
});

process.on("SIGTERM", () => {
  restoreTsconfig();
  process.exit(143);
});
