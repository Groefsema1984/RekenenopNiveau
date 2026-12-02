import { weekmailHandler } from '../_shared/weekmail.js';
import { maakDeps } from '../_shared/deps.ts';
Deno.serve(weekmailHandler(maakDeps()));
