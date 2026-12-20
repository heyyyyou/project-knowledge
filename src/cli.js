import { toolkitVersion } from "./core/install-manager.js";
import { runInit } from "./commands/init.js";
import { runUpdate } from "./commands/update.js";
import { runUninstall } from "./commands/uninstall.js";
import { runDoctor } from "./commands/doctor.js";
import { runStatus } from "./commands/status.js";
import { runCheck } from "./commands/check.js";
import { runPrompt } from "./commands/prompt.js";
import { runWhere } from "./commands/where.js";
import { runHelp } from "./commands/help.js";

export async function main(argv) {
	const [cmd, ...rest] = argv;
	switch (cmd) {
		case undefined:
		case "help":
		case "-h":
		case "--help":
			runHelp();
			return;
		case "prompt":
			if (rest.some((arg) => arg === "--help" || arg === "-h")) {
				runHelp("prompt");
				return;
			}
			runPrompt(rest);
			return;
		case "init":
			if (rest.some((arg) => arg === "--help" || arg === "-h")) {
				runHelp("init");
				return;
			}
			await runInit(rest);
			return;
		case "update":
			if (rest.some((arg) => arg === "--help" || arg === "-h")) {
				runHelp("update");
				return;
			}
			runUpdate(rest);
			return;
		case "version":
		case "-V":
		case "--version":
			console.log(toolkitVersion());
			return;
		case "uninstall":
			runUninstall(rest);
			return;
		case "doctor":
			runDoctor(rest);
			return;
		case "status":
			runStatus(rest);
			return;
		case "check":
			runCheck(rest);
			return;
		case "where":
			runWhere();
			return;
		default:
			console.error(`unknown command: ${cmd}`);
			console.error("Run pk help for usage.");
			process.exit(1);
	}
}
