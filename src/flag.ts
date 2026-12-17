// The flag of the hunt on the home page. Only the build reads this file: the scripts in the browser never hold the flag or the address behind it
import { createHash } from 'node:crypto';
export const FLAG = 'flag{you_read_the_source}';
// the hidden page lives at /flag/<key>/. src/site/chat.js works out the same key from whatever is typed
export const KEY = createHash('sha256').update(FLAG).digest('hex').slice(0, 16);
