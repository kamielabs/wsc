import { devSandboxPath, releaseStageConfigPath, WSC_TEXTS, wscConfigFileName } from "@data";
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
			workspaceInitOutsideSandbox: {
				name: "workspace.init.outside.sandbox",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace root is outside of the sandbox: {value}"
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
			workspaceExclusionRuleWarning: {
				name: "workspace.exclusion.rule.warning",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.warning,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "{file}: \"{pattern}\" is NOT excluded from version control ({issue}). Risk: {reason}"
			},
			workspaceExclusionRulesMissing: {
				name: "workspace.exclusion.rules.missing",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Workspace is unsafe, required version control exclusions are not applied: {rules}"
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
			targetNotSupported: {
				name: "target.not.supported",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.error,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Action \"{action}\" is not available for target {target}"
			},
			sandboxInvalidPath: {
				name: "sandbox.invalid.path",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Sandbox mode is enabled but no valid sandbox path is defined"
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
			targetPathOutsideSandbox: {
				name: "target.path.outside.sandbox",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Target path is outside of the sandbox: {path}"
			},
			targetProjectOrphan: {
				name: "target.project.orphan",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Project does not belong to any WSC workspace: {path}"
			},
			consoleInvalidSetting: {
				name: "console.invalid.setting",
				phase: CoreEventPhase.runtime,
				level: CoreLevel.fatal,
				kind: CoreEventKind.message,
				scope: CoreEventScope.app,
				template: "Invalid console setting {name}: \"{value}\""
			}
		},
		texts: WSC_TEXTS,
		stages: {
			default: {
				options: {
					sandboxed: {
						env: "WSC_SANDBOXED",
						default: false
					},
					sandboxPath: {
						env: "WSC_SANDBOX_PATH",
						default: devSandboxPath
					}
				}
			},
			release: {
				file: releaseStageConfigPath + wscConfigFileName,
				options: {
					lang: {
						env: "NODE_CLI_LANG",
						default: "en"
					}
				}
			}
		},
		globals: {
			wsc: {
				target: {
					env: "WSC_TARGET",
					default: "[auto]",
					cli: [{

						long: "global",
						short: "g",
						value: "[global]"
					}, {
						long: "target-path",
						short: "t",
						aliases: ["tp"],
						valueHint: "<path>"
					}]
				}
			},
			console: {
				level: {
					env: "CONSOLE_LEVEL",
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
					}, {
						long: "warning",
						short: "W",
						value: "warning"
					}, {
						long: "error",
						short: "E",
						value: "error"
					}, {
						long: "fatal",
						short: "F",
						value: "fatal"
					}]
				},
				quiet: {
					env: "CONSOLE_QUIET",
					default: false,
					cli: [{
						long: "quiet",
						short: "q",
						value: true
					}]
				},
				showLevel: {
					env: "CONSOLE_SHOW_LEVEL",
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
					env: "CONSOLE_SHOW_TIMESTAMP",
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
					env: "CONSOLE_SHOW_PHASE",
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
					env: "CONSOLE_DISPLAY_MODE",
					default: "pretty",
					cli: [{
						long: "pretty",
						short: "p",
						value: "pretty"
					}, {
						long: "raw",
						short: "r",
						value: "raw"
					}]
				},
				colorMode: {
					env: "CONSOLE_COLORS",
					default: true,
					cli: [{
						long: "colors",
						value: true
					}, {
						long: "no-colors",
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
							noInteractive: {
								description: "Init with default configuration and perform action silently, no user interaction",
								long: "no-interactive",
								short: "y",
								aliases: ["yes"],
								value: true
							},
							forceInteractive: {
								description: "Force User Interactions before any init action",
								long: "interactive",
								short: "i",
								aliases: ["ask"],
								value: true
							},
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
						options: {
							script: {
								long: "script",
								short: "s",
								aliases: ["yes", "y"],
								description: "Do not ask for confirmation while overriding a persisted setting",
								value: true
							}
						},
						argsHint: ["<key> <value>"]
					},
					reset: {
						description: "Reset settings to default of current target",
						options: {
							script: {
								long: "script",
								short: "s",
								aliases: ["yes", "y"],
								description: "Do not ask for confirmation before reseting settings",
								value: true
							}
						}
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
