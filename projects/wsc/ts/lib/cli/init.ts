import { defaultLogFile, devSandboxPath, GlobalConfigEnv, releaseStageConfigPath, WSC_TEXTS, wscConfigFileName } from "@data";
import { CLI, CoreEventKind, CoreLevel, CoreEventPhase, CoreEventScope } from "@kamie-oss/core";
import { WSCAppType } from "@types";



export const cliInstance = (WSCApp: WSCAppType) => {
	return CLI.init({
		app: WSCApp,
		settings: {
			defaultStageName: "dev"
		},
		events: {
			unexpectedTarget: {
				name: "unexpected.target",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "WSC Tool could not determinate target, please check your settings"
			},
			globalConfigSettingNotFound: {
				name: "global.config.setting.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Setting {name} not found"
			},
			workspaceConfigSettingNotFound: {
				name: "workspace.config.setting.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Setting {name} not found in workspace configuration: {file}"
			},
			globalConfigSetArgsMissing: {
				name: "global.config.set.args.missing",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "This command required exactly two arguments"
			},
			globalConfigUnsupportedStage: {
				name: "global.config.unsupported.stage",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Stage {detail} has no global configuration: {file}"
			},
			globalConfigInvalidLine: {
				name: "global.config.invalid.line",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid line {detail} in global configuration (expected KEY=VALUE). Fix it, or restore the defaults with: wsc -g config reset ({file})"
			},
			globalConfigDuplicateKey: {
				name: "global.config.duplicate.key",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Variable {detail} is defined twice in global configuration. Fix it, or restore the defaults with: wsc -g config reset ({file})"
			},
			globalConfigUnknownKey: {
				name: "global.config.unknown.key",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unknown variable {detail} in global configuration. Fix it, or restore the defaults with: wsc -g config reset ({file})"
			},
			globalConfigInvalidValue: {
				name: "global.config.invalid.value",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid or missing value of {detail} in global configuration. Fix it, or restore the defaults with: wsc -g config reset ({file})"
			},
			globalConfigInvalidEnv: {
				name: "global.config.invalid.env",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid value of environment variable {detail} (overrides global configuration {file})"
			},
			globalConfigSetInvalidValue: {
				name: "global.config.set.invalid.value",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid value for setting {name}: \"{value}\""
			},
			globalConfigSetDone: {
				name: "global.config.set.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Setting {name} ({env}) set to \"{value}\" in global configuration: {file}"
			},
			workspaceInitInvalidTarget: {
				name: "workspace.init.invalid.target",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Can't init a workspace in an already managed directory (workspace or project)"
			},
			workspaceInitForbiddenPath: {
				name: "workspace.init.forbidden.path",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "System paths are forbidden for workspace initialization: {value}"
			},
			workspaceInitOutsideHome: {
				name: "workspace.init.outside.home",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Only the current user's home directory is allowed under /home: {value}"
			},
			workspaceInitInvalidName: {
				name: "workspace.init.invalid.name",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid workspace name \"{value}\" (lowercase letters, digits, \".\", \"_\" and \"-\" only)"
			},
			workspaceInitInvalidProjectsPath: {
				name: "workspace.init.invalid.projects.path",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Projects path must be a sub-directory of the workspace: {value}"
			},
			workspaceInitNotDirectory: {
				name: "workspace.init.not.directory",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace root exists and is not a directory: {value}"
			},
			workspaceInitAlreadyManaged: {
				name: "workspace.init.already.managed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Directory is already managed by WSC (.ws/ found): {value}"
			},
			workspaceInitNotEmpty: {
				name: "workspace.init.not.empty",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Directory is not empty and not managed by WSC, nothing was touched: {value}"
			},
			workspaceConfigMissing: {
				name: "workspace.config.missing",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace found but {file} is missing: not a WSC workspace or legacy format"
			},
			workspaceConfigInvalidJson: {
				name: "workspace.config.invalid.json",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace configuration is not valid JSON: {file}"
			},
			workspaceConfigUnsupportedVersion: {
				name: "workspace.config.unsupported.version",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unsupported workspace configuration version {detail}: {file}"
			},
			workspaceConfigUnknownKey: {
				name: "workspace.config.unknown.key",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unknown key \"{detail}\" in workspace configuration (managed by WSC): {file}"
			},
			workspaceConfigInvalid: {
				name: "workspace.config.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid or missing \"{detail}\" in workspace configuration: {file}"
			},
			projectInitInvalidName: {
				name: "project.init.invalid.name",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid project name (lowercase letters, digits, \".\", \"_\", \"-\"): {value}"
			},
			projectInitInvalidType: {
				name: "project.init.invalid.type",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unknown project type \"{value}\" (see: wsc help projects init)"
			},
			projectInitNameTaken: {
				name: "project.init.name.taken",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "A project with this name already exists in the workspace: {value}"
			},
			projectInitNotDirectory: {
				name: "project.init.not.directory",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project path exists and is not a directory: {value}"
			},
			projectInitNotEmpty: {
				name: "project.init.not.empty",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project directory is not empty, nothing was touched: {value}"
			},
			rulesArgsInvalid: {
				name: "rules.args.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Usage: {usage}"
			},
			ruleNotFound: {
				name: "rule.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "No rule \"{id}\" in this workspace (see: wsc rules list)"
			},
			ruleInvalidSeverity: {
				name: "rule.invalid.severity",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid severity \"{value}\" for rule \"{id}\" (error, warning or off)"
			},
			ruleNotOverridden: {
				name: "rule.not.overridden",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Rule \"{id}\" is not overridden, it already has its default severity ({value}), nothing was done"
			},
			ruleSetDone: {
				name: "rule.set.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Rule \"{id}\" set to {value}: {file}"
			},
			ruleResetDone: {
				name: "rule.reset.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Rule \"{id}\" back to its default severity ({value}): {file}"
			},
			projectArgsInvalid: {
				name: "project.args.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Usage: {usage}"
			},
			projectInitNameRequired: {
				name: "project.init.name.required",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project name required without an interactive terminal: wsc projects init <name>"
			},
			projectsCheckFailed: {
				name: "projects.check.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Projects check failed, {count} error(s):\n{issues}"
			},
			workspaceCheckFailed: {
				name: "workspace.check.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace check failed, {count} error(s):\n{issues}"
			},
			workspaceCheckWarning: {
				name: "workspace.check.warning",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.warning,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{item}"
			},
			packageManagerUnavailable: {
				name: "package.manager.unavailable",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Cannot run \"{command}\" ({detail}), nothing was done"
			},
			toolchainArgsInvalid: {
				name: "toolchain.args.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Usage: {usage}"
			},
			toolchainNotReady: {
				name: "toolchain.not.ready",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{capability}: {count} project(s) cannot run it:\n{issues}"
			},
			toolchainFailed: {
				name: "toolchain.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{capability} failed on {path} ({reason}): {command}"
			},
			toolchainProcessFailed: {
				name: "toolchain.process.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Could not start {command}: {detail}"
			},
			toolchainCheckWarning: {
				name: "toolchain.check.warning",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.warning,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{item}"
			},
			toolchainSetupFailed: {
				name: "toolchain.setup.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Cannot set up the toolchain: {file} cannot be read, nothing was done"
			},
			projectUnmanagedWarning: {
				name: "project.unmanaged.warning",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.warning,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{path}: not a WSC project (no .pj/), only WSC projects belong to the projects directory"
			},
			projectConfigMissing: {
				name: "project.config.missing",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project found but {file} is missing: not a WSC project"
			},
			projectConfigInvalidJson: {
				name: "project.config.invalid.json",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project configuration is not valid JSON: {file}"
			},
			projectConfigUnsupportedVersion: {
				name: "project.config.unsupported.version",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unsupported project configuration version {detail}: {file}"
			},
			projectConfigUnknownKey: {
				name: "project.config.unknown.key",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unknown key \"{detail}\" in project configuration (managed by WSC): {file}"
			},
			projectConfigInvalid: {
				name: "project.config.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid or missing \"{detail}\" in project configuration: {file}"
			},
			workspaceExclusionRuleWarning: {
				name: "workspace.exclusion.rule.warning",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.warning,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{file}: \"{pattern}\" is NOT excluded from version control ({issue}). Risk: {reason}"
			},
			versionControlExclusionsUnsupported: {
				name: "version.control.exclusions.unsupported",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Version control \"{value}\" cannot exclude files: workspace safety rules cannot be applied"
			},
			optionInvalidValue: {
				name: "option.invalid.value",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Option --{option} expects a text value"
			},
			exclusionArgsInvalid: {
				name: "exclusion.args.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid arguments, expected: {usage}"
			},
			exclusionNotFound: {
				name: "exclusion.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "No exclusion named \"{name}\" in this workspace (see: wsc vcs exclusions list)"
			},
			exclusionAlreadyExists: {
				name: "exclusion.already.exists",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Custom exclusion \"{name}\" already exists: {file}"
			},
			exclusionIsBuiltin: {
				name: "exclusion.is.builtin",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "\"{name}\" is a builtin exclusion: change its severity with: wsc vcs exclusions set {name} <severity>"
			},
			exclusionBuiltinNotRemovable: {
				name: "exclusion.builtin.not.removable",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Builtin exclusion \"{name}\" cannot be removed, turn it off with: wsc vcs exclusions set {name} off"
			},
			exclusionCustomOff: {
				name: "exclusion.custom.off",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Custom exclusion \"{name}\" cannot be turned off, remove it with: wsc vcs exclusions remove {name}"
			},
			exclusionInvalidName: {
				name: "exclusion.invalid.name",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid exclusion name \"{name}\" (one path segment, no slash, no space)"
			},
			exclusionInvalidSeverity: {
				name: "exclusion.invalid.severity",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid severity \"{value}\" for exclusion \"{name}\""
			},
			exclusionSetDone: {
				name: "exclusion.set.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Exclusion \"{name}\" severity set to {value}: {file} (apply with: wsc vcs exclusions sync)"
			},
			exclusionResetDone: {
				name: "exclusion.reset.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Exclusion \"{name}\" back to its builtin severity ({value}): {file} (apply with: wsc vcs exclusions sync)"
			},
			exclusionAddDone: {
				name: "exclusion.add.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Custom exclusion \"{name}\" added ({value}): {file} (apply with: wsc vcs exclusions sync)"
			},
			exclusionRemoveDone: {
				name: "exclusion.remove.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Custom exclusion \"{name}\" removed: {file} (apply with: wsc vcs exclusions sync)"
			},
			exclusionsSyncInvalidMarkers: {
				name: "exclusions.sync.invalid.markers",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid WSC block markers in {value}: fix or remove them by hand, nothing was written"
			},
			exclusionsSyncDone: {
				name: "exclusions.sync.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Exclusions synchronized: {count} file(s) updated in {root}"
			},
			exclusionsSyncDryRun: {
				name: "exclusions.sync.dry.run",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Dry run: {count} file(s) would be updated in {root}, nothing written"
			},
			targetNotSupported: {
				name: "target.not.supported",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Action \"{action}\" is not available for target {target}"
			},
			loggerWriteFailed: {
				name: "logger.write.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.warning,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Log file could not be written, logging is disabled for this run: {file} ({detail})"
			},
			confirmationRequired: {
				name: "confirmation.required",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Confirmation required but nobody can be asked (quiet console or no interactive terminal): run again with -y/--yes before the module, nothing was done"
			},
			confirmationDeclined: {
				name: "confirmation.declined",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Aborted, nothing was done"
			},
			globalConfigResetBackup: {
				name: "global.config.reset.backup",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Previous global configuration saved as {file}"
			},
			globalConfigResetDone: {
				name: "global.config.reset.done",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.info,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Global configuration reset to defaults: {file}"
			},
			sandboxInvalidPath: {
				name: "sandbox.invalid.path",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Sandbox mode is enabled but no valid sandbox path is defined"
			},
			sandboxPathNotFound: {
				name: "sandbox.path.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Sandbox directory not found (create it or change the sandbox path): {path}"
			},
			targetPathNotFound: {
				name: "target.path.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Target path not found: {path}"
			},
			targetPathUnmanaged: {
				name: "target.path.unmanaged",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Target path is not inside a WSC workspace or project: {path}"
			},
			targetProjectOrphan: {
				name: "target.project.orphan",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project does not belong to any WSC workspace: {path}"
			},
			targetWorkspaceNotFound: {
				name: "target.workspace.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "No WSC workspace found from {path}: --workspace and --project only work inside a workspace (use --target-path otherwise)"
			},
			targetProjectInvalidName: {
				name: "target.project.invalid.name",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid project name: {path}"
			},
			targetProjectNotFound: {
				name: "target.project.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "No WSC project at {path} (see: wsc projects list)"
			},
			targetConflict: {
				name: "target.conflict",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "--project cannot be combined with another target ({target}): use one of --global, --workspace, --target-path, --project"
			}
		},
		texts: WSC_TEXTS,
		channels: {
			log: {
				description: "WSC log file"
			}
		},
		stages: {
			default: {
				options: {
					sandboxed: {
						env: GlobalConfigEnv.sandboxed,
						default: true
					},
					sandboxPath: {
						env: GlobalConfigEnv.sandboxPath,
						default: devSandboxPath
					}
				}
			},
			release: {
				file: releaseStageConfigPath + wscConfigFileName,
				options: {
					lang: {
						env: GlobalConfigEnv.lang,
						default: "en"
					}
				}
			}
		},
		globals: {
			wsc: {
				target: {
					env: GlobalConfigEnv.target,
					default: "[auto]",
					cli: [{

						long: "global",
						short: "g",
						value: "[global]"
					}, {
						long: "workspace",
						short: "w",
						value: "[workspace]"
					}, {
						long: "target-path",
						short: "t",
						aliases: ["tp"],
						valueHint: "<path>"
					}]
				},
				// Project of the enclosing workspace, by name ("" = none).
				project: {
					env: GlobalConfigEnv.project,
					default: "",
					cli: [{
						long: "project",
						short: "p",
						valueHint: "<name>"
					}]
				},
				// Script mode: every change is confirmed without asking.
				yes: {
					env: GlobalConfigEnv.yes,
					default: false,
					cli: [{
						long: "yes",
						short: "y",
						value: true
					}]
				}
			},
			console: {
				level: {
					env: GlobalConfigEnv.consoleLevel,
					default: "info",
					cli: [{
						long: "trace",
						short: "T",
						value: "trace"
					}, {
						long: "debug",
						short: "D",
						value: "debug"
					}, {
						long: "info",
						short: "I",
						value: "info"
					}]
				},
				quiet: {
					env: GlobalConfigEnv.consoleQuiet,
					default: false,
					cli: [{
						long: "quiet",
						short: "q",
						value: true
					}]
				},
				showLevel: {
					env: GlobalConfigEnv.consoleShowLevel,
					default: false,
					cli: [{
						long: "show-level",
						value: true
					}, {
						long: "hide-level",
						value: false
					}]
				},
				showTS: {
					env: GlobalConfigEnv.consoleShowTimestamp,
					default: false,
					cli: [{
						long: "show-timestamp",
						aliases: ["show-ts"],
						value: true
					}, {
						long: "hide-timestamp",
						aliases: ["hide-ts"],
						value: false
					}]
				},
				showPhase: {
					env: GlobalConfigEnv.consoleShowPhase,
					default: false,
					cli: [{
						long: "show-phase",
						value: true
					}, {
						long: "hide-phase",
						value: false
					}]
				},
				displayMode: {
					env: GlobalConfigEnv.consoleDisplayMode,
					default: "pretty",
					cli: [{
						long: "pretty",
						value: "pretty"
					}, {
						long: "raw",
						short: "r",
						value: "raw"
					}]
				},
				colorMode: {
					env: GlobalConfigEnv.consoleColors,
					default: true,
					cli: [{
						long: "colors",
						value: true
					}, {
						long: "no-colors",
						value: false
					}]
				}
			},
			log: {
				enabled: {
					env: GlobalConfigEnv.logEnabled,
					default: true,
					cli: [{
						long: "log",
						value: true
					}, {
						long: "no-log",
						value: false
					}]
				},
				level: {
					env: GlobalConfigEnv.logLevel,
					default: "trace",
					cli: [{
						long: "log-trace",
						value: "trace"
					}, {
						long: "log-debug",
						value: "debug"
					}, {
						long: "log-info",
						value: "info"
					}]
				},
				scope: {
					env: GlobalConfigEnv.logScope,
					default: "app",
					cli: [{
						long: "log-app",
						value: "app"
					}, {
						long: "log-core",
						value: "core"
					}]
				},
				file: {
					env: GlobalConfigEnv.logFile,
					default: defaultLogFile,
					cli: [{
						long: "log-file",
						valueHint: "<path>"
					}]
				},
				colorMode: {
					env: GlobalConfigEnv.logColors,
					default: false,
					cli: [{
						long: "log-colors",
						value: true
					}, {
						long: "log-no-colors",
						value: false
					}]
				},
				showTS: {
					env: GlobalConfigEnv.logShowTimestamp,
					default: true,
					cli: [{
						long: "log-show-timestamp",
						aliases: ["log-show-ts"],
						value: true
					}, {
						long: "log-hide-timestamp",
						aliases: ["log-hide-ts"],
						value: false
					}]
				},
				showLevel: {
					env: GlobalConfigEnv.logShowLevel,
					default: true,
					cli: [{
						long: "log-show-level",
						value: true
					}, {
						long: "log-hide-level",
						value: false
					}]
				},
				showScope: {
					env: GlobalConfigEnv.logShowScope,
					default: true,
					cli: [{
						long: "log-show-scope",
						value: true
					}, {
						long: "log-hide-scope",
						value: false
					}]
				},
				showPhase: {
					env: GlobalConfigEnv.logShowPhase,
					default: true,
					cli: [{
						long: "log-show-phase",
						value: true
					}, {
						long: "log-hide-phase",
						value: false
					}]
				}
			}
		},
		modules: {
			workspaces: {
				description: "Manage Workspaces with WSC",
				aliases: ["ws"],
				actions: {
					init: {
						aliases: ["i"],
						description: "Init a new WSC Workspace",
						options: {
							name: {
								description: "Defines Workspace name",
								long: "name",
								short: "n",
								valueHint: "<name>"
							},
							rootPath: {
								description: "Ensure and force new Workspace root path",
								long: "root",
								short: "r",
								valueHint: "<path>"
							},
							projectPath: {
								description: "Defines custom projects root path",
								long: "projects-path",
								short: "p",
								aliases: ["projects", "pp"],
								valueHint: "<path>"
							}
						}
					},
					check: {
						aliases: ["c"],
						description: "Check the health of the current Workspace (version control exclusions for now)"
					}
				}
			},
			projects: {
				description: "Manage the Projects of the current Workspace",
				aliases: ["pj"],
				actions: {
					init: {
						aliases: ["i"],
						description: "Create a new project in the projects directory (asks for missing values in an interactive terminal, defaults otherwise)",
						argsHint: ["<name>"],
						options: {
							type: {
								description: "Project type (default: ts)",
								long: "type",
								valueHint: "<type>"
							},
							dryRun: {
								description: "Show what would be created, write nothing",
								long: "dry-run",
								short: "n",
								value: true
							}
						}
					},
					list: {
						aliases: ["ls", "l"],
						description: "List the directories of the projects directory and their state (ok, invalid, unmanaged)"
					},
					check: {
						aliases: ["c"],
						description: "Check the target project, or every project from the workspace (configuration, location, package manifest name)"
					}
				}
			},
			vcs: {
				description: "Version control of the current Workspace",
				aliases: ["vc"],
				modules: {
					exclusions: {
						description: "Manage the version control exclusions of the current Workspace",
						aliases: ["ex", "excl"],
						actions: {
							list: {
								aliases: ["ls", "l"],
								description: "List the effective exclusions (builtin, overridden, custom) and their state"
							},
							set: {
								aliases: ["s"],
								description: "Set the severity of an exclusion: <name> <error|warning|off> (off: builtin only)"
							},
							add: {
								aliases: ["a"],
								description: "Add a custom exclusion: [--directory] <name> [error|warning] (default error)",
								options: {
									directory: {
										description: "The exclusion matches directories only",
										long: "directory",
										short: "d",
										aliases: ["dir"],
										value: true
									}
								}
							},
							remove: {
								aliases: ["rm", "r"],
								description: "Remove a custom exclusion, or reset a builtin one to its severity: <name>"
							},
							sync: {
								aliases: ["sy"],
								description: "Rewrite the WSC block of the exclusion files from the effective exclusions (lines outside are kept)",
								options: {
									dryRun: {
										description: "Show what would change, write nothing",
										long: "dry-run",
										short: "n",
										value: true
									}
								}
							}
						}
					}
				}
			},
			rules: {
				description: "Rules WSC guarantees on the standard files of the current Workspace (tools, package scripts, package manifests)",
				aliases: ["rl"],
				actions: {
					list: {
						aliases: ["ls", "l"],
						description: "List every rule: id, level (workspace or project), default and applied severity, what it guarantees"
					},
					set: {
						aliases: ["s"],
						description: "Set the severity of a rule for the workspace: <id> <error|warning|off> (off: WSC no longer checks nor writes it)",
						argsHint: ["<id>", "<severity>"],
						options: {
							dryRun: {
								description: "Validate the change, write nothing",
								long: "dry-run",
								short: "n",
								value: true
							}
						}
					},
					remove: {
						aliases: ["rm", "r"],
						description: "Remove the workspace override of a rule, back to its default severity: <id>",
						argsHint: ["<id>"],
						options: {
							dryRun: {
								description: "Validate the change, write nothing",
								long: "dry-run",
								short: "n",
								value: true
							}
						}
					}
				}
			},
			config: {
				description: "Configure WSC Core",
				aliases: ["cfg", "settings"],
				actions: {
					show: {
						description: "Show Current WSC Configuration",
						aliases: ["s", "get"],
						argsHint: ["[setting]"]
					},
					set: {
						description: "Update Persistent WSC Setting",
						argsHint: ["<key> <value>"]
					},
					reset: {
						description: "Reset settings to default of current target"
					}
				}
			},
			lint: {
				description: "Lint the target project, or every project from the workspace (package script \"lint\", run by the package manager)",
				defaultAction: {
					__defaultAction__: {
						description: "Run the lint script: from a project, this project; from the workspace, every project, one at a time, stopping at the first failure"
					}
				}
			},
			typecheck: {
				description: "Type-check the target project, or every project from the workspace (package script \"typecheck\", run by the package manager)",
				defaultAction: {
					__defaultAction__: {
						description: "Run the typecheck script: from a project, this project; from the workspace, every project, one at a time, stopping at the first failure"
					}
				}
			},
			bundle: {
				description: "Bundle the target project, or every project from the workspace (package script \"bundle\", run by the package manager)",
				defaultAction: {
					__defaultAction__: {
						description: "Run the bundle script: from a project, this project; from the workspace, every project, one at a time, stopping at the first failure"
					}
				}
			},
			build: {
				description: "Build the target project, or every project from the workspace (package script \"build\" chaining the build steps of the language, run by the package manager)",
				defaultAction: {
					__defaultAction__: {
						description: "Run the build script: from a project, this project; from the workspace, every project, one at a time, stopping at the first failure"
					}
				}
			},
			test: {
				description: "Test the target project, or every project from the workspace (package script \"test\", run by the package manager)",
				defaultAction: {
					__defaultAction__: {
						description: "Run the test script: from a project, this project; from the workspace, every project, one at a time, stopping at the first failure"
					}
				}
			},
			daemons: {
				description: "Manage WSC daemoned tools",
				aliases: ["d"],
				actions: {
					list: {
						description: "List all daemons ad their status ",
						aliases: ["l"]
					}
				}
			}
		}
	});
}
