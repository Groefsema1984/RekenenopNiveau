import { ouderHandler } from '../_shared/handlers.js';
import { maakDeps } from '../_shared/deps.ts';
Deno.serve(ouderHandler(maakDeps()));
