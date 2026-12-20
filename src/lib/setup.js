// Checks shared by the setup actions.
import { UserError } from './config.js';
import { canAdministerProject, getProject } from './jira.js';

// Settings are site-wide, so only an admin of the project may change them.
export async function requireProjectAdmin(projectKey) {
  const project = await getProject(projectKey);
  if (!project) {
    throw new UserError(
      `Jira project ${projectKey} was not found, or you cannot see it. `
      + 'Create it first (a team-managed project works), then try again.',
    );
  }
  if (!(await canAdministerProject(projectKey))) {
    throw new UserError(`Only an admin of the ${projectKey} project can change GuidelineGuard's settings.`);
  }
  return project;
}
