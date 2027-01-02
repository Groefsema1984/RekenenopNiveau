import { gesprekHandler } from '../_shared/gesprek.js';
import { maakDeps } from '../_shared/deps.ts';
Deno.serve(gesprekHandler(maakDeps()));
