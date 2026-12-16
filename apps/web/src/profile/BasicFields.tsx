import { useState } from 'react';
import { Choice, Field } from '../account/forms.js';
import { COLLEGE_YEARS, STATUSES, type Profile, type Status } from './model.js';

/** What you are doing now, where, and which year: the later questions follow the first answer. */
export function StudyFields({ from }: { from?: Profile | null }) {
  const [status, setStatus] = useState<Status | ''>(from?.status ?? '');
  const finished = status === 'fresher' || status === 'working';
  return (
    <>
      <Choice id="status" label="What are you doing now?" value={status} onChange={(e) => setStatus(e.target.value as Status | '')} required>
        <option value="" disabled>
          Choose one
        </option>
        {STATUSES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </Choice>
      {status !== '' && (
        <div className="acct__pair" data-one={status === 'school' || status === 'other' || undefined}>
          <Field id="college" label={status === 'school' ? 'School name' : status === 'other' ? 'College or workplace (optional)' : 'College name'} type="text" autoComplete="organization" maxLength={120} defaultValue={from?.college ?? ''} required={status !== 'other'} />
          {status === 'college' && (
            <Choice id="year" label="Which year?" defaultValue={COLLEGE_YEARS.some((y) => y === from?.year) ? from?.year : ''} required>
              <option value="" disabled>
                Choose
              </option>
              {COLLEGE_YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </Choice>
          )}
          {finished && <Field key="finished" id="year" label="Year you finished" type="text" inputMode="numeric" maxLength={4} defaultValue={/^\d{4}$/.test(from?.year ?? '') ? from?.year : ''} placeholder={String(new Date().getFullYear())} required />}
        </div>
      )}
    </>
  );
}

export function PhoneField({ from }: { from?: string }) {
  return <Field id="phone" label="Mobile number" type="tel" autoComplete="tel" inputMode="tel" maxLength={20} placeholder="98765 43210" defaultValue={from ?? ''} required />;
}
