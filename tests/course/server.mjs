import { spawn } from "node:child_process";

const python = String.raw`
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

server = ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler)
print(f"READY:{server.server_address[1]}", flush=True)
server.serve_forever()
`;

export async function startServer() {
  const child = spawn("python3", ["-u", "-c", python], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "inherit"],
  });

  let output = "";
  let port;
  const ready = new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Local server did not become ready in 10 seconds")),
      10_000,
    );

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/READY:(\d+)/);
      if (match) {
        port = Number(match[1]);
        clearTimeout(timeout);
        resolve();
      }
    });
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      if (!port) {
        clearTimeout(timeout);
        reject(new Error(`Local server exited before readiness (${code})`));
      }
    });
  });

  try {
    await ready;
    const url = `http://127.0.0.1:${port}`;
    const response = await fetch(`${url}/shapes/overview/box.html`);
    if (!response.ok) {
      throw new Error(`Local server readiness request returned ${response.status}`);
    }

    return {
      url,
      async stop() {
        if (child.exitCode === null) {
          child.kill("SIGTERM");
          await new Promise((resolve) => child.once("exit", resolve));
        }
      },
    };
  } catch (error) {
    if (child.exitCode === null) child.kill("SIGTERM");
    throw error;
  }
}
