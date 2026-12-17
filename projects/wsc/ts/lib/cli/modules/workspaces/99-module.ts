import { WorkspacesCheckAction, WorkspacesInitAction } from "@cli/modules/workspaces";

/**
 * Module workspaces (ws): registers one hook per action, one file per action.
 */
export const WorkspacesModule = () => {
	WorkspacesInitAction();
	WorkspacesCheckAction();
}
