import { i01 } from './i01-url-shortener.js';
import { i02 } from './i02-webhook.js';
import { i03 } from './i03-google-docs.js';
import { i04 } from './i04-top-k-songs.js';
import { i05 } from './i05-yelp.js';
import { i06 } from './i06-rate-limiter.js';
import { i07 } from './i07-pastebin.js';
import { i08 } from './i08-realtime-monitoring.js';
import { i09 } from './i09-typeahead.js';
import { i10 } from './i10-comment-system.js';
import { i11 } from './i11-twitter.js';
import { i12 } from './i12-whatsapp.js';
import { i13 } from './i13-dropbox.js';
import { i14 } from './i14-youtube.js';
import { i15 } from './i15-uber.js';
import { i16 } from './i16-google-maps.js';
import { i17 } from './i17-ticketmaster.js';
import { i18 } from './i18-netflix.js';
import type { InterviewPrompt } from './types.js';

export * from './types.js';

/**
 * The 18 high-level interview prompts (System Design brief §5), in checklist order I1..I18.
 * Each design is Odyssey's own; see each prompt's credit. All 18 built (2026-12-07).
 */
export const INTERVIEW: ReadonlyArray<InterviewPrompt> = [i01, i02, i03, i04, i05, i06, i07, i08, i09, i10, i11, i12, i13, i14, i15, i16, i17, i18];
