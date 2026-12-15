import { cliInstance } from "@cli";
import { beforeActionHook } from "@cli/actions";
import { setDevStageDefaults } from "@cli/defaults";
import { globalOptionsHook } from "@cli/globals";
import { ConfigModule } from "@cli/modules/config";
import { WorkspacesModule } from "@cli/modules/workspaces";
import { devStageHook, releaseStageHook } from "@cli/stages";
import { WSCApp } from "@app";

export const cli = cliInstance(WSCApp);

export async function wscBootstrap() {

	// Load Dev Stage default values to the core
	setDevStageDefaults();

	// Define Stage Hooks (global configuration file)
	devStageHook();
	releaseStageHook();

	// GlobalsHook
	globalOptionsHook();

	// Before every action: invalid global configuration guard
	beforeActionHook();

	// Modules
	ConfigModule();
	WorkspacesModule();


	// We should init WSC Classes here ig
	// so for example the targetManager (for knowing if we're in global, workspace or project ) should be initialized here
	// and called in actions to define the real target etc 
	await cli.run();
}
