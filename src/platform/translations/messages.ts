import { settingsMessages } from './settings';
import { workspaceMessages } from './workspace';
import { productMessages } from './product';
import { marketMessages } from './market';
import { calculatorMessages } from './calculator';
import { chartMessages } from './chart';
import { resultMessages } from './results';
import { feedbackMessages } from './feedback';

export type LocalizedMessage = readonly [hindi: string, marathi: string, punjabi: string];
export const messages = Object.fromEntries([settingsMessages, workspaceMessages, productMessages, marketMessages, calculatorMessages, chartMessages, resultMessages, feedbackMessages].join('\n').trim().split('\n').map(row => {
  const [key, hi, mr, pa] = row.split('|');
  return [key, [hi, mr, pa] satisfies LocalizedMessage];
}));
