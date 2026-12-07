/**
 * Nodding Along episode schedule. Source of truth is noddingalong.tech/llms.txt;
 * refresh the bundled copy with `npm run sync:nodding-along`.
 */
import episodes from '../data/nodding-along-episodes.json';
import type { Episode } from './nodding-along-schedule';

export * from './nodding-along-schedule';

export const NODDING_ALONG_EPISODES: Episode[] = episodes;
