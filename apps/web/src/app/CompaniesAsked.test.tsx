// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { askedBy } from '../content/companies/companies.js';
import { companyLogo } from '../content/companies/logos.js';
import { CompaniesAsked } from './CompaniesAsked.js';
import { SOURCES } from './creditSources.js';

afterEach(cleanup);

describe('the "Asked at" line', () => {
  it('names four companies, counts the rest, and lists every one with its proof', () => {
    const rows = askedBy('dsa', ['t0002']);
    render(<CompaniesAsked bank="dsa" ids={['t0002']} />);
    expect(rows.length).toBeGreaterThan(4);
    const line = document.querySelector('summary')?.textContent ?? '';
    for (const r of rows.slice(0, 4)) expect(line).toContain(r.company.name);
    expect(line).toContain(`and ${String(rows.length - 4)} more`);
    const items = [...document.querySelectorAll('.pasked__row')];
    expect(items.length).toBe(rows.length);
    for (const i of items) expect(within(i as HTMLElement).getAllByRole('link', { hidden: true }).length).toBeGreaterThan(0);
  });

  it('draws the logo of each company that has one, and prints the name of one that has none', () => {
    const rows = askedBy('dsa', ['t0002']).slice(0, 4);
    render(<CompaniesAsked bank="dsa" ids={['t0002']} />);
    const said = [...document.querySelectorAll('.pasked__co')];
    expect(said.length).toBe(4);
    said.forEach((el, i) => {
      const name = rows[i]?.company.name ?? '';
      const drawn = companyLogo(name) !== undefined;
      expect(el.querySelectorAll('img').length, name).toBe(drawn ? 1 : 0);
      expect(el.querySelector('.u-visually-hidden') !== null, name).toBe(drawn);
    });
  });

  it('says which are product-based, in words', () => {
    render(<CompaniesAsked bank="dsa" ids={['t0006']} />);
    expect(document.body.textContent).toMatch(/\d+ of these \d+ are product-based companies\./);
    expect(document.body.textContent).toContain('Finance');
  });

  it('says there is no public record rather than staying silent', () => {
    render(<CompaniesAsked bank="dsa" ids={['t0001']} />);
    expect(screen.getByText('No public record found of a company asking this.')).toBeVisible();
  });

  it('sends the credit link to a section that exists', () => {
    expect(SOURCES.map((s) => s.id)).toContain('company-reports');
  });
});
