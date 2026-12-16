import { Button, Icon } from '@odyssey/ui';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Field, Outcome, read, useAction } from '../account/forms.js';
import { Picture } from '../account/Picture.js';
import { useSession, type AccountUser } from '../account/session.js';
import { placeKind, useHomeFacts } from '../app/useHomeFacts.js';
import { isPracticeStudio, problemRoute } from '../practice/catalogues.js';
import { countsByStudio, streakDays, type AttemptRecord } from '../practice/model/attempts.js';
import { agoPhrase } from '../practice/relative.js';
import { useAttempts } from '../practice/useAttempts.js';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { STUDIOS, STUDIO_BY_ID } from '../studios/registry.js';
import { Flame } from '../streak/Flame.js';
import { PhoneField, StudyFields } from './BasicFields.js';
import { YearGrid } from './YearGrid.js';
import { longestStreak, perDay, problemsPerDay, wonDays } from './days.js';
import { EMPTY, readBasics, readLink, studyLine, useProfile, type Problem, type Profile } from './model.js';
import '../app/page.css';
import './ProfilePage.css';

/**
 * `#/profile`: who somebody is and what they have done here, on one page. Every figure is counted
 * from the judged attempts in this browser. `#/profile/edit` changes the words.
 */
export function ProfilePage({ editing, onGo }: { editing: boolean; onGo: (part: string | null) => void }) {
  const session = useSession();
  if (session.kind !== 'in') return null;
  return editing ? (
    <Edit key={session.user.uid} user={session.user} onDone={() => onGo(null)} />
  ) : (
    <View key={session.user.uid} user={session.user} onEdit={() => onGo('edit')} />
  );
}

const LANGUAGE: Readonly<Record<string, string>> = { java: 'Java', cpp: 'C++', python: 'Python', javascript: 'JavaScript', sql: 'SQL' };

const shortLink = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');

/** The first pass of each problem, newest first. */
function firstPasses(attempts: ReadonlyArray<AttemptRecord>): ReadonlyArray<AttemptRecord> {
  const first = new Map<string, AttemptRecord>();
  for (const a of attempts) {
    if (a.verdict !== 'passed') continue;
    const k = `${a.studio}/${a.problemId}`;
    const was = first.get(k);
    if (was === undefined || a.at < was.at) first.set(k, a);
  }
  return [...first.values()].sort((x, y) => (x.at < y.at ? 1 : -1));
}

function View({ user, onEdit }: { user: AccountUser; onEdit: () => void }) {
  const [profile] = useProfile(user.uid);
  const p = profile ?? EMPTY;
  const { attempts } = useAttempts();
  const { facts, titleOf } = useHomeFacts(null);
  const days = useMemo(() => perDay(attempts), [attempts]);
  const problems = useMemo(() => problemsPerDay(attempts), [attempts]);
  const counts = useMemo(() => countsByStudio(attempts), [attempts]);
  const solved = useMemo(() => firstPasses(attempts), [attempts]);
  const streak = streakDays(attempts);
  const won = useMemo(() => wonDays(attempts), [attempts]);
  const longest = useMemo(() => longestStreak(won), [won]);
  const passed = solved.length;
  const studiosTouched = STUDIOS.filter((s) => isPracticeStudio(s.id) && counts[s.id as keyof typeof counts].problemsPassed > 0).length;
  const languages = useMemo(() => {
    const n = new Map<string, number>();
    for (const a of solved) {
      const l = LANGUAGE[a.language ?? (a.studio === 'sql' ? 'sql' : '')];
      if (l !== undefined) n.set(l, (n.get(l) ?? 0) + 1);
    }
    return [...n].sort((x, y) => y[1] - x[1]);
  }, [solved]);
  const goals = [
    { name: 'First problem passed', has: passed, of: 1 },
    { name: '7 days in a row', has: longest, of: 7 },
    { name: '25 problems passed', has: passed, of: 25 },
    { name: 'A pass in 4 studios', has: studiosTouched, of: 4 },
    { name: '30 days in a row', has: longest, of: 30 },
    { name: '100 problems passed', has: passed, of: 100 },
  ];
  const links = [p.github, p.linkedin, p.website].filter((x) => x !== '');
  const now = new Date();

  return (
    <div className="pg prof">
      <div className="prof__inner">
        <aside className="prof__who" aria-label="About you">
          <Picture user={user} />
          <div>
            <h1 className="prof__name">{user.name === '' ? 'Your profile' : user.name}</h1>
            {p.headline !== '' && <p className="prof__headline">{p.headline}</p>}
          </div>
          <Button variant="secondary" onClick={onEdit}>
            Edit profile
          </Button>
          {p.about !== '' && <p className="prof__about">{p.about}</p>}
          <dl className="prof__facts">
            {profile !== null && studyLine(p) !== '' && <Fact term="Studies">{studyLine(p)}</Fact>}
            {p.city !== '' && <Fact term="City">{p.city}</Fact>}
            <Fact term="Email">
              {user.email}
              <span className="prof__note">{user.verified ? 'Confirmed' : 'Not confirmed'}</span>
            </Fact>
            {p.phone !== '' && <Fact term="Phone">{p.phone}</Fact>}
            {links.length > 0 && (
              <Fact term="Links">
                {links.map((l) => (
                  <a key={l} className="pg__link prof__link" href={l} target="_blank" rel="noreferrer noopener">
                    {shortLink(l)}
                  </a>
                ))}
              </Fact>
            )}
          </dl>
          {p.skills.length > 0 && (
            <ul className="prof__skills" aria-label="Skills">
              {p.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}
          <p className="prof__private">
            Only you can see this page. Your email, your password and who sees your progress are in your{' '}
            <a className="pg__link" href="#/account">
              account
            </a>
            .
          </p>
        </aside>

        <div className="prof__did">
          <section className="prof__top" aria-label="Totals">
            <div className="prof__streak" data-theme="dark">
              <Flame lit={won.has(localDate(now))} size={72} />
              <p className="prof__streak-n">{streak}</p>
              <div>
                <p className="prof__streak-say">{streak === 1 ? 'day in a row' : 'days in a row'}</p>
                <p className="prof__streak-more">
                  {won.has(localDate(now)) ? 'Today is done.' : streak === 0 ? 'Solve one problem today to start.' : 'Solve one problem today to keep it.'}
                </p>
              </div>
            </div>
            <dl className="prof__totals">
              <Total n={passed} label={passed === 1 ? 'problem passed' : 'problems passed'} />
              <Total n={attempts.length} label={attempts.length === 1 ? 'attempt' : 'attempts'} />
              <Total n={days.size} label={days.size === 1 ? 'active day' : 'active days'} />
              <Total n={longest} label="longest streak" />
            </dl>
          </section>

          <section aria-labelledby="prof-year">
            <h2 className="prof__h" id="prof-year">
              The last year
            </h2>
            <YearGrid days={days} problems={problems} />
          </section>

          <div className="prof__pair">
            <section aria-labelledby="prof-studios">
              <h2 className="prof__h" id="prof-studios">
                By studio
              </h2>
              <ul className="prof__bars">
                {STUDIOS.filter((s) => isPracticeStudio(s.id)).map((s) => {
                  const n = counts[s.id as keyof typeof counts].problemsPassed;
                  const of = facts[s.id]?.problems ?? null;
                  return (
                    <li key={s.id}>
                      <a className="prof__bar" href={`#/${s.id}`} style={{ ['--part' as string]: String(of === null || of === 0 ? 0 : n / of) }}>
                        <span>{s.title}</span>
                        <span className="prof__bar-n">
                          {n}
                          {of !== null && ` of ${of.toLocaleString('en')}`}
                        </span>
                        <span className="prof__track" aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
              {languages.length > 0 && (
                <ul className="prof__langs" aria-label="Problems passed by language">
                  {languages.map(([l, n]) => (
                    <li key={l}>
                      {l} <strong>{n}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section aria-labelledby="prof-goals">
              <h2 className="prof__h" id="prof-goals">
                Milestones
              </h2>
              <ul className="prof__goals">
                {goals.map((g) => (
                  <li key={g.name} data-got={g.has >= g.of || undefined}>
                    <span className="prof__goal-mark" aria-hidden="true">
                      {g.has >= g.of && <Icon name="check" size={16} />}
                    </span>
                    <span>{g.name}</span>
                    <span className="prof__goal-n">{g.has >= g.of ? 'Reached' : `${String(g.has)} of ${String(g.of)}`}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section aria-labelledby="prof-recent">
            <h2 className="prof__h" id="prof-recent">
              Recently passed
            </h2>
            {solved.length === 0 ? (
              <p className="pg__text">
                Nothing yet.{' '}
                <a className="pg__link" href="#/dsa/bank">
                  Open the problems
                </a>{' '}
                and submit one; it shows up here.
              </p>
            ) : (
              <ul className="prof__recent">
                {solved.slice(0, 8).map((a) => {
                  const studio = STUDIO_BY_ID.get(a.studio);
                  const place = isPracticeStudio(a.studio) ? problemRoute(a.studio, a.problemId) : a.problemId;
                  const t = titleOf(a.studio, place);
                  return (
                    <li key={`${a.studio}/${a.problemId}`}>
                      <a className="prof__row" href={`#/${a.studio}/${place}`}>
                        <span>
                          {t.kind === 'known' ? t.title : t.kind === 'loading' ? 'Loading the name…' : `A ${studio?.title ?? ''} ${placeKind(place).kind}`}
                        </span>
                        <span className="prof__row-meta">
                          {studio?.title}, {agoPhrase(a.at, now)}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Total({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{n.toLocaleString('en')}</dd>
    </div>
  );
}

function Edit({ user, onDone }: { user: AccountUser; onDone: () => void }) {
  const [profile, save] = useProfile(user.uid);
  const p = profile ?? EMPTY;
  const { busy, said, run, setSaid } = useAction();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const [about, setAbout] = useState(p.about.length);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const t = (n: string) => read(form, n).trim();
    const wrong = (x: Problem) => {
      setSaid({ kind: 'fault', text: x.text });
      form.querySelector<HTMLElement>(`#${x.field}`)?.focus();
    };
    const name = t('name');
    if (name === '') return wrong({ field: 'name', text: 'Enter your name.' });
    const basics = readBasics({ status: t('status'), college: t('college'), year: t('year'), phone: t('phone') });
    if ('field' in basics) return wrong(basics);
    const github = readLink(t('github'), 'github.com/');
    if (github === null) return wrong({ field: 'github', text: 'Enter your GitHub user name, or the link to your GitHub page.' });
    const linkedin = readLink(t('linkedin'), 'linkedin.com/in/');
    if (linkedin === null) return wrong({ field: 'linkedin', text: 'Enter the link to your LinkedIn page.' });
    const website = readLink(t('website'));
    if (website === null) return wrong({ field: 'website', text: 'That website address is not complete. It looks like example.com.' });
    const skills = t('skills')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '');
    const next: Profile = {
      ...basics,
      headline: t('headline'),
      about: t('about'),
      city: t('city'),
      skills: [...new Set(skills)].slice(0, 20),
      github,
      linkedin,
      website,
    };
    void run(async (c) => {
      if (name !== user.name) await c.rename(name);
      if (!save(next)) throw Object.assign(new Error('not kept'), { code: 'odyssey/not-kept' });
      return null;
    }).then((ok) => ok && onDone());
  };

  return (
    <div className="pg prof">
      <form className="prof__edit" onSubmit={submit} noValidate>
        <h1 className="prof__name acct__title" tabIndex={-1} ref={title}>
          Edit your profile
        </h1>
        <fieldset className="prof__set">
          <legend className="prof__h">You</legend>
          <div className="acct__pair">
            <Field id="name" label="Name" type="text" autoComplete="name" maxLength={80} defaultValue={user.name} required />
            <Field id="headline" label="Headline" type="text" maxLength={100} defaultValue={p.headline} placeholder="Final-year student, learning backend" />
          </div>
          <div className="acct__field">
            <label className="acct__label" htmlFor="about">
              About you
            </label>
            <textarea
              className="acct__input prof__area"
              id="about"
              name="about"
              rows={4}
              maxLength={400}
              defaultValue={p.about}
              aria-describedby="about-n"
              onChange={(e) => setAbout(e.target.value.length)}
            />
            <p className="acct__hint" id="about-n">
              {about} of 400 letters
            </p>
          </div>
          <div className="acct__pair">
            <Field id="city" label="City" type="text" autoComplete="address-level2" maxLength={80} defaultValue={p.city} />
            <PhoneField from={p.phone} />
          </div>
        </fieldset>
        <fieldset className="prof__set">
          <legend className="prof__h">Studies and work</legend>
          <StudyFields from={profile} />
          <Field id="skills" label="Skills, with commas between them" type="text" maxLength={300} defaultValue={p.skills.join(', ')} placeholder="Java, SQL, React" />
        </fieldset>
        <fieldset className="prof__set">
          <legend className="prof__h">Links</legend>
          <div className="acct__pair">
            <Field id="github" label="GitHub" type="text" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={p.github} placeholder="your user name" />
            <Field id="linkedin" label="LinkedIn" type="text" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={p.linkedin} placeholder="linkedin.com/in/you" />
          </div>
          <Field id="website" label="Website" type="text" autoCapitalize="none" spellCheck={false} maxLength={200} defaultValue={p.website} placeholder="example.com" />
        </fieldset>
        <Outcome said={said} />
        <div className="acct__row prof__save">
          <Button type="submit" variant="primary" loading={busy}>
            {busy ? 'Saving…' : 'Save profile'}
          </Button>
          <Button variant="quiet" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
