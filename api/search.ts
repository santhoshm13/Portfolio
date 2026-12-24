import { createSearchMiddleware } from '../server/handler.ts';

// Keep the same request limits and response handling as local development.
export const config = { api: { bodyParser: false } };
const search = createSearchMiddleware();
export default search;
