export function runHelp() {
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
  pk init --agent none            Only create .project-knowledge/config.json
  pk init --target .myide/skills/project-knowledge
  pk prompt init                  Print paths & hard-stop rules for any terminal AI
`);
}
