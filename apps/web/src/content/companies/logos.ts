/**
 * The logo of each company that has one we may use (`source/logos.json` names where each came from).
 * The files are `public/companies/*`, fetched only when a row that shows them is on screen. A logo
 * belongs to its company and is here only to say which company is meant.
 */
import { LOGO_DATA } from './logos.generated.js';

export interface CompanyLogoFile {
  readonly file: string;
  /** Width over height of the drawn mark. */
  readonly ratio: number;
}

export function companyLogo(name: string): CompanyLogoFile | undefined {
  const l = Object.hasOwn(LOGO_DATA, name) ? LOGO_DATA[name] : undefined;
  return l === undefined ? undefined : { file: l[0], ratio: l[1] };
}
