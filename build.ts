const result = await new Deno.Command("deno", {
  args: [
    "bundle",
    "--platform=browser",
    "--minify",
    "--no-npm",
    "--no-remote",
    "src/main.ts",
  ],
  stderr: "inherit",
}).output();
if (!result.success) Deno.exit(1);
const html = (await Deno.readTextFile("src/index.html")).replace(
  "/*game*/",
  () => new TextDecoder().decode(result.stdout),
);
await Deno.mkdir("dist", { recursive: true });
await Deno.writeTextFile("dist/game.html", html);
if (Deno.args.includes("dev")) {
  Deno.serve({ hostname: "127.0.0.1", port: 8000 }, () =>
    new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    }));
}
