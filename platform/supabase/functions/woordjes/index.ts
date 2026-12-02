import { woordjesHandler } from '../_shared/handlers.js';
import { maakDeps } from '../_shared/deps.ts';
Deno.serve(woordjesHandler(maakDeps()));
