import { tellerHandler } from '../_shared/handlers.js';
import { maakDeps } from '../_shared/deps.ts';
Deno.serve(tellerHandler(maakDeps()));
