import { schoolHandler } from '../_shared/school.js';
import { maakDeps } from '../_shared/deps.ts';
Deno.serve(schoolHandler(maakDeps()));
