export function runHelp(command) {
	if (command === "prompt") {
		console.log(`Usage: pk prompt [init|understand|document|update|incident|review|status] [--full | --paths]

  No workflow outputs available workflow names and local rules paths.
  Without --full/--paths, prints a short instruction for an AI with file access.
  --full prints the entry rules and workflow for a new AI conversation. It does not
    run code analysis or call an AI; paste the output into a project-capable assistant.
  --paths prints the installed rule and workflow paths.

An installed Skill can also be invoked by name in a compatible Agent. Help does not
require a ready knowledge base. Check the resulting document edits with pk check.`);
		return;
	}
	if (command === "init") {
		console.log(`Usage: pk init [project-dir] --agent <id[,id]> [--scope project|user] [--scaffold | --no-scaffold]

  --agent <id>       Install the Skill only under the chosen adapter id (or --target).
  --scope user       User-level Skill install; default is this project.
  --target <dir>     Custom skill directory (use the client's supported location).
  --scaffold         Also create missing entry files/dirs in the project; --no-scaffold skips this.
  --knowledge-root <relative-path>  Knowledge root inside the project (default: docs/project-knowledge).
  --preset <id|dirs> minimal | standard | service | frontend | directory names.
  --dry-run          Preview planned writes. --force explicitly overwrites managed Skill conflicts.

Installing a Skill does NOT generate project knowledge or trigger AI analysis.
Open the consuming project, ask the AI to use project-knowledge understand (or init).
No known adapter support? Use pk prompt understand --full with your project-capable AI.
See README/USAGE or docs/using-in-your-project.md for actual prompts and directory details.`);
		return;
	}
	if (command === "update") {
		console.log(`Usage: pk update [project-dir] [--agent <id> | --target <dir>] [--scope project|user]

  Update installed Skill files. This is NOT a project knowledge-document update.
  Ask your AI to run the Skill's update workflow to review code changes and propose
  knowledge edits. Use these commands instead to refresh the installation:

  pk update --scope project --dry-run   Preview the managed Skill changes.
  pk update --scope project             Update the installed copy; preserve manual conflicts.
  pk update --target <dir>              Update one explicit manager-owned install.
  pk update --scope project --force     Explicitly overwrite managed conflicts only.

Reinstall the global CLI separately when updating the tool itself.`);
		return;
	}
	console.log(`project-knowledge (pk) — local Toolkit CLI + Portable Agent Skill

Install / lifecycle:
  pk init [dir]                   Auto-scan Agents + optional KB scaffold wizard (TTY)
  pk init --agent <spec>          <id>[,<id>…] | all | none (known + dynamically scanned)
  pk init --target <dir>          Install to any custom skill directory
  pk init --scaffold              Directly create knowledge dir scaffold + README/INDEX/config
  pk init --no-scaffold           Skip scaffold prompt
  pk init --knowledge-root <path> Scaffold target dir (default: docs/project-knowledge)
  pk init --preset <spec>         minimal | standard | service | frontend | dir1,dir2
  pk init --scope user            Install for current user (alias: --global)
  pk init --dry-run               Show plan only
  pk init --force                 Overwrite user-modified managed files
  pk update [--agent|--target]    Safe upgrade (auto-discovers installed + custom targets)
  pk uninstall [--agent|--target] Remove intact managed files only
  pk doctor                       CLI + scanned agents + skill + manifest health
  pk status                       Project knowledge config / init state
  pk check [knowledgeRoot]        Lint knowledge docs (exit 0 if not initialized)
  pk prompt [workflow]            Agent-agnostic terminal entry (--paths | --full)
  pk where / version / help

Auto-scan:
  - Knows mainstream Agents (cursor, claude, agents, codex, opencode, windsurf,
    copilot, gemini, cline, roo, trae, kiro, pi)
  - Dynamically scans project & home for any .<tool>/skills or .<tool>/agent/skills
  - Fallback: --target <dir> or [c] Custom directory in interactive init

Examples:
  pk init                         Scan & pick interactively
  pk init --agent none --no-scaffold  Only create .project-knowledge/config.json
  pk init --target .myide/skills/project-knowledge
  pk prompt init --full           Rules for a new project-capable AI conversation

  For option details: pk prompt --help | pk init --help | pk update --help
`);
}
