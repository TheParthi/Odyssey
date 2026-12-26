// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ASKED_DATA } from '../../content/companies/companies.generated.js';
import { companyLogo } from '../../content/companies/logos.js';
import { LOGO_DATA } from '../../content/companies/logos.generated.js';
import { CompanyTags } from './parts.js';

afterEach(cleanup);

const files = () => [...document.querySelectorAll('img')].map((i) => i.getAttribute('src'));
const spoken = () => document.querySelector('.lco > .u-visually-hidden')?.textContent;

describe('the companies on a row', () => {
  it('shows three logos, counts the rest, and says every name', () => {
    const names = ['Amazon', 'Google', 'Microsoft', 'Apple', 'Uber'];
    render(<CompanyTags names={names} />);
    expect(files()).toEqual(['/companies/amazon.svg', '/companies/google.svg', '/companies/microsoft.svg']);
    expect(document.querySelector('.lco__more')).toHaveTextContent('+2');
    expect(document.querySelector('.lco__tag')).toBeNull();
    expect(spoken()).toBe(`Asked at: ${names.join(', ')}`);
    expect(document.querySelector('.lco')).toHaveAttribute('title', `Asked at: ${names.join(', ')}`);
  });

  it('puts a company without a logo in the count when another has one', () => {
    render(<CompanyTags names={['SurveySparrow', 'Amazon']} />);
    expect(files()).toEqual(['/companies/amazon.svg']);
    expect(document.querySelector('.lco__more')).toHaveTextContent('+1');
    expect(spoken()).toContain('SurveySparrow');
  });

  it('prints one name when no company on the row has a logo', () => {
    render(<CompanyTags names={['SurveySparrow', 'Accolite']} />);
    expect(files()).toEqual([]);
    expect(document.querySelector('.lco__tag')).toHaveTextContent('SurveySparrow');
    expect(document.querySelector('.lco__more')).toHaveTextContent('+1');
  });
});

// That every file is there, and no other, is checked on disk by `npm run lint:companies`.
describe('the logo files', () => {
  it('are each for one company we name', () => {
    const known = new Set(ASKED_DATA.companies.map((c) => c.name));
    expect(Object.keys(LOGO_DATA).filter((name) => !known.has(name))).toEqual([]);
    const files = Object.values(LOGO_DATA).map(([file]) => file);
    expect(new Set(files).size).toBe(files.length);
    expect(files.length).toBeGreaterThan(150);
  });

  it('has none for a name that is only a word of the language', () => {
    expect(companyLogo('constructor')).toBeUndefined();
  });
});
