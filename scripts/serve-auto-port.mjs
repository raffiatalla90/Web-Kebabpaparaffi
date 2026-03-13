import net from "node:net";
import { spawn } from "node:child_process";

const HOST = "127.0.0.1";
const START_PORT = 8000;
const MAX_PORT = 8100;

function isPortAvailable(port, host) {
    return new Promise((resolve) => {
        const server = net.createServer();

        server.once("error", () => {
            resolve(false);
        });

        server.once("listening", () => {
            server.close(() => resolve(true));
        });

        server.listen(port, host);
    });
}

async function findFreePort(start, max, host) {
    for (let port = start; port <= max; port += 1) {
        if (await isPortAvailable(port, host)) {
            return port;
        }
    }

    throw new Error(`No available port found between ${start}-${max}`);
}

async function run() {
    const port = await findFreePort(START_PORT, MAX_PORT, HOST);

    console.log(`\n[backend] Using ${HOST}:${port}`);

    const child = spawn(
        "php",
        ["artisan", "serve", `--host=${HOST}`, `--port=${port}`],
        {
            stdio: "inherit",
        }
    );

    const shutdown = (signal) => {
        if (!child.killed) {
            child.kill(signal);
        }
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));

    child.on("exit", (code) => {
        process.exit(code ?? 0);
    });
}

run().catch((error) => {
    console.error(`[backend] ${error.message}`);
    process.exit(1);
});
