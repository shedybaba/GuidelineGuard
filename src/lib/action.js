// Wraps an action handler so failures come back as { error } for the agent
// instead of an exception.
import { UserError } from './config.js';
import { ApiError, UserRequiredError } from './http.js';

export function action(name, handler) {
  return async (payload, context) => {
    try {
      return await handler(payload || {}, context);
    } catch (err) {
      console.error(`${name} failed:`, err);
      if (err instanceof UserError || err instanceof ApiError || err instanceof UserRequiredError) {
        return { error: err.message };
      }
      return { error: `${name} failed unexpectedly: ${err?.message || err}` };
    }
  };
}
