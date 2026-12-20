import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

export function hashBuffer(buf) {
	return createHash("sha256").update(buf).digest("hex");
}

export function hashFile(filePath) {
	if (!existsSync(filePath)) return null;
	return hashBuffer(readFileSync(filePath));
}
