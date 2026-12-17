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

			configKeyNotFound: {
				name: "config.key.not.found",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Key {key} not found in the referential of target {target} (wsc config show lists the keys)"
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
				template: "No WSC workspace found from {path}: --workspace only works inside a workspace (use --target-path otherwise)"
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
				template: "No WSC project at {path}"
			},
			targetConflict: {
				name: "target.conflict",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "--project cannot be combined with another target ({target}): use one of --global, --workspace, --target-path, --project"
			},
			referentialFileMissing: {
				name: "referential.file.missing",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "WSC file missing: {file}"
			},
			referentialFileInvalidJson: {
				name: "referential.file.invalid.json",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Not valid JSON: {file}"
			},
			referentialFileUnsupportedVersion: {
				name: "referential.file.unsupported.version",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unsupported format version {detail}: {file}"
			},
			referentialFileUnknownKey: {
				name: "referential.file.unknown.key",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Unknown key \"{detail}\" (file managed by WSC): {file}"
			},
			referentialFileInvalid: {
				name: "referential.file.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid or missing \"{detail}\": {file}"
			},
			referentialProjectsNotDirectory: {
				name: "referential.projects.not.directory",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Projects path exists and is not a directory: {file}"
			},
			referentialProjectNameMismatch: {
				name: "referential.project.name.mismatch",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project name \"{detail}\" differs from its directory \"{expected}\": {file}"
			},
			referentialProjectLanguageMismatch: {
				name: "referential.project.language.mismatch",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Language \"{detail}\" belongs to ecosystem \"{expected}\": {file}"
			},
			runInvalidTransition: {
				name: "run.invalid.transition",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid run transition: {detail} (WSC internal error, nothing more was done)"
			},
			optionInvalidValue: {
				name: "option.invalid.value",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Option --{option} expects a text value"
			},
			workspaceInitArgsInvalid: {
				name: "workspace.init.args.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Usage: {usage}"
			},
			workspaceCheckArgsInvalid: {
				name: "workspace.check.args.invalid",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Usage: {usage}"
			},
			workspaceCheckFailed: {
				name: "workspace.check.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace \"{name}\" check failed: {errors} error(s), {warnings} warning(s), {off} off"
			},
			workspaceInitTargetOption: {
				name: "workspace.init.target.option",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "ws init works on the WSC working directory only: run it without -g, -w, -t or -p (target requested: {target})"
			},
			workspaceInitInvalidName: {
				name: "workspace.init.invalid.name",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid workspace name \"{value}\" (lowercase letters, digits, \".\", \"_\" and \"-\", starting with a letter or a digit): choose one with --name=<name>"
			},
			workspaceInitAlreadyManaged: {
				name: "workspace.init.already.managed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "This directory already belongs to a WSC workspace or project ({path}): nothing was written"
			},
			workspaceInitNotEmpty: {
				name: "workspace.init.not.empty",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Directory is not empty and not managed by WSC, nothing was written: {path}"
			},
			workspaceInitForbiddenPath: {
				name: "workspace.init.forbidden.path",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "System paths are forbidden for a workspace, nothing was written: {path}"
			},
			workspaceInitOutsideHome: {
				name: "workspace.init.outside.home",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Only the current user's home directory is allowed under /home, nothing was written: {path}"
			},
			planResourceConflict: {
				name: "plan.resource.conflict",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Plan refused: {path} exists on disk but is not what WSC expects (file instead of directory, or the other way round), nothing was written"
			},
			planOrderImpossible: {
				name: "plan.order.impossible",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Plan refused: no order satisfies the preconditions of {path} (declaration error), nothing was written"
			},
			applyFailed: {
				name: "apply.failed",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Stopped at {path}: {detail} ({done} done, 1 not done, {notAttempted} not attempted). Nothing was rolled back: fix the cause, then run again"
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
				// Project of the enclosing workspace, by name (projects/<name>).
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
			workspaces: {
				description: "Manage the WSC workspace",
				aliases: ["ws"],
				actions: {
					init: {
						aliases: ["i"],
						description: "Create a WSC workspace in the WSC working directory (empty, not managed): shows the plan, asks, then writes",
						options: {
							name: {
								description: "Workspace name (default: the directory name)",
								long: "name",
								valueHint: "<name>"
							},
							dryRun: {
								description: "Show the plan, write nothing",
								long: "dry-run",
								short: "n",
								value: true
							}
						}
					},
					check: {
						aliases: ["c"],
						description: "Check the workspace of the target (from the workspace or one of its projects) against what WSC declares: never writes, exit 1 on an error"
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
