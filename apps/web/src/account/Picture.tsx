import { useState } from 'react';
import type { AccountUser } from './session.js';
import './AccountPage.css';

/** The picture Google gave, or the first letter of the name. */
export function Picture({ user }: { user: AccountUser }) {
  const [broken, setBroken] = useState(false);
  if (user.photo !== null && !broken) {
    return <img className="acct__picture" src={user.photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  }
  const letter = [...(user.name === '' ? user.email : user.name)][0] ?? '';
  return (
    <span className="acct__picture" aria-hidden="true">
      {letter.toUpperCase()}
    </span>
  );
}
