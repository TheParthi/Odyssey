import type { LldChange } from '../../../change.js';
import { CONTRACTS_B6 } from '../contracts-b6.js';

const ops = (id: string): LldChange['ops'] => CONTRACTS_B6[id]?.ops ?? [];
const patch = (id: string, add: Readonly<Record<string, string>>): LldChange['ops'] => ops(id).map((o) => (add[o.op] === undefined ? o : { ...o, does: `${o.does}${add[o.op] ?? ''}` }));
const refusal = (id: string, extra: string): string => `${CONTRACTS_B6[id]?.refusal ?? ''}${extra === '' ? '' : ` After the change also: ${extra}.`}`;

/** Runnable requirement changes for the problems of batch-06 (see change.ts). Expected outputs were produced by the v2 references and checked by hand. */
export const CHANGES_B6: Readonly<Record<string, LldChange>> = {
  'lld-42': {
    id: 'lld-42',
    index: 1,
    change: 'Filter on several attributes.',
    ops: [...patch('lld-42', {"subscribe":" After the change: instead of filter, filters: { key, value }[] (at least one) takes only messages matching every pair, described as \"(only k1=v1 and k2=v2)\"."})],
    refusal: refusal('lld-42', "an empty filters list (\"at least one filter\")"),
    cases: [
      { name: "only messages matching every attribute are queued", kind: 'example', input: [{"op":"topic","name":"orders"},{"op":"subscribe","sub":"eu-big","topic":"orders","filters":[{"key":"region","value":"eu"},{"key":"size","value":"big"}]},{"op":"publish","topic":"orders","body":"a","attrs":{"region":"eu","size":"big"}},{"op":"publish","topic":"orders","body":"b","attrs":{"region":"eu","size":"small"}},{"op":"publish","topic":"orders","body":"c","attrs":{"region":"us","size":"big"}},{"op":"pull","sub":"eu-big"},{"op":"ack","sub":"eu-big"},{"op":"pull","sub":"eu-big"}], expected: ["topic orders created","eu-big subscribed to orders (only region=eu and size=big)","m1 on orders → eu-big","m2 on orders → no subscribers","m3 on orders → no subscribers","eu-big ← m1 \"a\" (attempt 1)","eu-big acked m1","eu-big: nothing to pull"], why: "AllOf composes AttributeFilters: a message must match every one." },
      { name: "replay from start uses the composite filter", kind: 'edge', input: [{"op":"topic","name":"t"},{"op":"publish","topic":"t","body":"x","attrs":{"a":"1","b":"2"}},{"op":"publish","topic":"t","body":"y","attrs":{"a":"1"}},{"op":"subscribe","sub":"s","topic":"t","filters":[{"key":"a","value":"1"},{"key":"b","value":"2"}],"fromStart":true},{"op":"stats","sub":"s"}], expected: ["topic t created","m1 on t → no subscribers","m2 on t → no subscribers","s subscribed to t (only a=1 and b=2); replayed 1","s: 1 queued, 0 in flight, 0 acked, 0 dead-lettered"], why: "fromStart replays only the retained messages that match all attributes." },
    ],
    invalid: [
      { name: "an empty filter list", input: [{"op":"topic","name":"t"},{"op":"subscribe","sub":"s","topic":"t","filters":[]}], error: "at least one filter", why: "An AllOf with no parts would silently accept everything." },
    ],
  },
  'lld-43': {
    id: 'lld-43',
    index: 0,
    change: '“Close friends” audience.',
    ops: [...patch('lld-43', {"post":" After the change audience may also be 'close' (\"(close friends)\"): only friends on the author's close-friends list see it."}), ...[{"op":"close","fields":"user: string, friend: string","does":"Adds a friend to the user's close-friends list. Output: \"<user> added <friend> to close friends\", or \"refused: <friend> is not a friend of <user>\"."}]],
    refusal: refusal('lld-43', ""),
    cases: [
      { name: "only close friends see a close-friends post", kind: 'example', input: [{"op":"join","user":"ann"},{"op":"join","user":"bob"},{"op":"join","user":"cat"},{"op":"request","from":"bob","to":"ann"},{"op":"accept","user":"ann","from":"bob"},{"op":"request","from":"cat","to":"ann"},{"op":"accept","user":"ann","from":"cat"},{"op":"close","user":"ann","friend":"bob"},{"op":"post","user":"ann","text":"secret","audience":"close","at":1},{"op":"like","user":"bob","post":"p1"},{"op":"like","user":"cat","post":"p1"},{"op":"feed","user":"cat","limit":5},{"op":"feed","user":"bob","limit":5}], expected: ["ann joined","bob joined","cat joined","bob → ann: friend request sent","ann accepted bob; now friends","cat → ann: friend request sent","ann accepted cat; now friends","ann added bob to close friends","p1 by ann (close friends)","bob liked p1 (1 like)","refused: cat cannot see p1","feed for cat: empty","feed for bob: p1 ann \"secret\""], why: "A CloseFriendsAudience reads the author's list; other friends cannot see or like the post." },
      { name: "only a friend can be a close friend", kind: 'edge', input: [{"op":"join","user":"ann"},{"op":"join","user":"dan"},{"op":"close","user":"ann","friend":"dan"},{"op":"post","user":"ann","text":"hi","audience":"close","at":0},{"op":"profile","viewer":"ann","user":"ann"},{"op":"profile","viewer":"dan","user":"ann"}], expected: ["ann joined","dan joined","refused: dan is not a friend of ann","p1 by ann (close friends)","ann as seen by ann: p1 \"hi\"","ann as seen by dan: nothing visible"], why: "The list is a subset of friends; the author always sees their own post." },
      { name: "unfriending removes close-friend visibility", kind: 'failure', input: [{"op":"join","user":"ann"},{"op":"join","user":"bob"},{"op":"request","from":"bob","to":"ann"},{"op":"accept","user":"ann","from":"bob"},{"op":"close","user":"ann","friend":"bob"},{"op":"post","user":"ann","text":"x","audience":"close","at":2},{"op":"unfriend","user":"ann","other":"bob"},{"op":"like","user":"bob","post":"p1"}], expected: ["ann joined","bob joined","bob → ann: friend request sent","ann accepted bob; now friends","ann added bob to close friends","p1 by ann (close friends)","ann and bob are no longer friends","refused: bob cannot see p1"], why: "Visibility is still decided at read time, so ending the friendship hides the post." },
    ],
    invalid: [
      { name: "close friend who never joined", input: [{"op":"join","user":"ann"},{"op":"close","user":"ann","friend":"zed"}], error: "Unknown user", why: "Users are checked as everywhere else." },
    ],
  },
  'lld-44': {
    id: 'lld-44',
    index: 0,
    change: 'Free hit after a no-ball.',
    ops: [...patch('lld-44', {"ball":" After the change: after a no-ball the next delivery is a free hit (a wide keeps it, a legal ball uses it up); out 'bowled' or 'caught' on it is refused with \"refused: free hit, the batter cannot be <bowled|caught>\" and nothing is recorded."})],
    refusal: refusal('lld-44', ""),
    cases: [
      { name: "no bowled or caught on the free hit", kind: 'example', input: [{"op":"start","home":{"name":"IND","players":["ana","bo","cy"]},"away":{"name":"AUS","players":["xi","yu","zed"]},"overs":1},{"op":"bowler","name":"xi"},{"op":"ball","runs":0,"extra":"noball"},{"op":"ball","runs":0,"out":"bowled"},{"op":"ball","runs":0,"out":"caught"},{"op":"ball","runs":4},{"op":"ball","runs":0,"out":"bowled"},{"op":"score"}], expected: ["IND vs AUS, 1 over a side; IND bat first","xi to bowl over 1","0.1 xi to ana: no-ball +1","refused: free hit, the batter cannot be bowled","refused: free hit, the batter cannot be caught","0.1 xi to ana: FOUR","0.2 xi to ana: OUT bowled (ana 4 off 3); partnership 5","IND 5/1 (0.2 ov)"], why: "After a no-ball the next legal ball is a free hit: bowled and caught are refused, and the free hit is used up by a legal ball." },
      { name: "a wide keeps the free hit", kind: 'edge', input: [{"op":"start","home":{"name":"IND","players":["ana","bo","cy"]},"away":{"name":"AUS","players":["xi","yu","zed"]},"overs":1},{"op":"bowler","name":"xi"},{"op":"ball","runs":1,"extra":"noball"},{"op":"ball","runs":0,"extra":"wide"},{"op":"ball","runs":0,"out":"caught"},{"op":"ball","runs":1,"out":"runout"},{"op":"score"}], expected: ["IND vs AUS, 1 over a side; IND bat first","xi to bowl over 1","0.1 xi to ana: no-ball +1, 1 run","0.1 xi to bo: wide +1","refused: free hit, the batter cannot be caught","0.1 xi to bo: 1 run, OUT runout (bo 1 off 1); partnership 4","IND 4/1 (0.1 ov)"], why: "The free hit carries over a wide to the next legal ball." },
      { name: "a run out still counts on a free hit", kind: 'failure', input: [{"op":"start","home":{"name":"IND","players":["ana","bo","cy"]},"away":{"name":"AUS","players":["xi","yu","zed"]},"overs":1},{"op":"bowler","name":"xi"},{"op":"ball","runs":0,"extra":"noball"},{"op":"ball","runs":0,"out":"runout"},{"op":"ball","runs":0,"out":"bowled"},{"op":"score"}], expected: ["IND vs AUS, 1 over a side; IND bat first","xi to bowl over 1","0.1 xi to ana: no-ball +1","0.1 xi to ana: OUT runout (ana 0 off 2); partnership 1","0.2 xi to cy: OUT bowled (cy 0 off 1); partnership 0; innings over: IND 1/2 (0.2 ov); AUS need 2 from 6 balls","IND 1/2 (0.2 ov) | AUS 0/0 (0 ov); need 2 from 6 balls"], why: "Only bowled and caught are prevented." },
    ],
    invalid: [
    ],
  },
  'lld-45': {
    id: 'lld-45',
    index: 1,
    change: 'Sections meet twice a week.',
    ops: [...patch('lld-45', {"section":" After the change: also?: { day, start, end } adds a second weekly meeting; the label lists both as \"<day> <start>–<end> & <day> <start>–<end>\" everywhere a slot is shown, and clashes compare every pair."})],
    refusal: refusal('lld-45', "two meetings of one section that overlap (\"Section slots overlap\")"),
    cases: [
      { name: "a clash on the second weekly meeting is found", kind: 'example', input: [{"op":"course","code":"CS1","credits":3,"prereqs":[]},{"op":"course","code":"MA1","credits":3,"prereqs":[]},{"op":"section","id":"A","course":"CS1","capacity":5,"day":"Mon","start":9,"end":11,"also":{"day":"Wed","start":9,"end":11}},{"op":"section","id":"B","course":"MA1","capacity":5,"day":"Tue","start":9,"end":11,"also":{"day":"Wed","start":10,"end":12}},{"op":"section","id":"C","course":"MA1","capacity":5,"day":"Tue","start":9,"end":11,"also":{"day":"Wed","start":11,"end":13}},{"op":"student","name":"sam","completed":[],"maxCredits":12},{"op":"open"},{"op":"enroll","student":"sam","section":"A"},{"op":"enroll","student":"sam","section":"B"},{"op":"enroll","student":"sam","section":"C"},{"op":"schedule","student":"sam"}], expected: ["course CS1 (3 credits)","course MA1 (3 credits)","section A: CS1, Mon 9–11 & Wed 9–11, 5 seats","section B: MA1, Tue 9–11 & Wed 10–12, 5 seats","section C: MA1, Tue 9–11 & Wed 11–13, 5 seats","student sam (completed none; max 12 credits)","registration open","sam enrolled in A (3 credits; 3/12)","refused: clashes with A (Mon 9–11 & Wed 9–11)","sam enrolled in C (3 credits; 6/12)","sam: A Mon 9–11 & Wed 9–11, C Tue 9–11 & Wed 11–13; 6/12 credits"], why: "A section holds several TimeSlots; TimeConflictRule compares every pair, and slots that only touch do not clash." },
    ],
    invalid: [
      { name: "a section whose two meetings overlap", input: [{"op":"course","code":"CS1","credits":3,"prereqs":[]},{"op":"section","id":"A","course":"CS1","capacity":5,"day":"Mon","start":9,"end":11,"also":{"day":"Mon","start":10,"end":12}}], error: "Section slots overlap", why: "A section cannot clash with itself." },
      { name: "a second meeting that is not a real interval", input: [{"op":"course","code":"CS1","credits":3,"prereqs":[]},{"op":"section","id":"A","course":"CS1","capacity":5,"day":"Mon","start":9,"end":11,"also":{"day":"Wed","start":12,"end":10}}], error: "Invalid time slot", why: "The second slot is validated like the first." },
    ],
  },
  'lld-46': {
    id: 'lld-46',
    index: 1,
    change: 'Fees per trade.',
    ops: [...patch('lld-46', {}), ...[{"op":"fee","fields":"amount: number (integer >= 0)","does":"Sets the flat fee per trade, paid by the seller out of that trade's proceeds (at most the proceeds). Output: \"fee <n> per trade (seller pays)\"."},{"op":"fees","fields":"","does":"Output: \"fees collected <total>\"."}]],
    refusal: refusal('lld-46', "a fee that is negative or not an integer (\"non-negative integer\")"),
    cases: [
      { name: "the seller pays a fee on each trade", kind: 'example', input: [{"op":"account","name":"al","cash":1000},{"op":"account","name":"bo","cash":0,"holdings":{"ACME":10}},{"op":"fee","amount":5},{"op":"limit","user":"al","side":"buy","symbol":"ACME","qty":3,"price":20},{"op":"limit","user":"al","side":"buy","symbol":"ACME","qty":2,"price":21},{"op":"market","user":"bo","side":"sell","symbol":"ACME","qty":4},{"op":"portfolio","user":"bo"},{"op":"portfolio","user":"al"},{"op":"fees"}], expected: ["al opened with 1000 cash","bo opened with 0 cash, ACME 10","fee 5 per trade (seller pays)","o1 buy 3 ACME @ 20: resting 3","o2 buy 2 ACME @ 21: resting 2","o3 market sell 4 ACME: filled 2 @ 21 (o2), 2 @ 20 (o1)","bo: cash 72 (held 0); ACME 6 (held 0)","al: cash 918 (held 20); ACME 4 (held 0)","fees collected 10"], why: "A FeePolicy is applied in settle once per trade, so a market order filled by two trades pays two fees." },
      { name: "a fee never exceeds the proceeds", kind: 'edge', input: [{"op":"account","name":"al","cash":100},{"op":"account","name":"bo","cash":0,"holdings":{"X":1}},{"op":"fee","amount":50},{"op":"limit","user":"bo","side":"sell","symbol":"X","qty":1,"price":3},{"op":"limit","user":"al","side":"buy","symbol":"X","qty":1,"price":3},{"op":"portfolio","user":"bo"},{"op":"fee","amount":0},{"op":"fees"}], expected: ["al opened with 100 cash","bo opened with 0 cash, X 1","fee 50 per trade (seller pays)","o1 sell 1 X @ 3: resting 1","o2 buy 1 X @ 3: filled 1 @ 3 (o1)","bo: cash 0 (held 0); no shares","fee 0 per trade (seller pays)","fees collected 3"], why: "The seller's cash cannot go below what it was; fee 0 switches fees off." },
    ],
    invalid: [
      { name: "a negative fee", input: [{"op":"fee","amount":-1}], error: "non-negative integer", why: "A fee is a charge, never a payment to the seller." },
    ],
  },
  'lld-47': {
    id: 'lld-47',
    index: 0,
    change: 'Family plan with shared skips.',
    ops: [...patch('lld-47', {"user":" After the change tier may also be 'family' with plan: string (\"<name> joined (family <plan>)\"): no ads, and all users of one plan share 3 skips in total, not reset by play.","skip":" For a family user with no shared skips left: \"refused: <user> has no skips left (family <plan>: 3 shared)\"."})],
    refusal: refusal('lld-47', "a family user without a plan (\"needs a plan\")"),
    cases: [
      { name: "family members share three skips", kind: 'example', input: [{"op":"track","id":"t1","title":"A","artist":"X","secs":100},{"op":"track","id":"t2","title":"B","artist":"X","secs":100},{"op":"track","id":"t3","title":"C","artist":"Y","secs":100},{"op":"user","name":"mum","tier":"family","plan":"home"},{"op":"user","name":"kid","tier":"family","plan":"home"},{"op":"playlist","user":"mum","name":"mix","tracks":["t1","t2","t3"]},{"op":"play","user":"mum","playlist":"mix"},{"op":"skip","user":"mum","listened":10},{"op":"skip","user":"mum","listened":40},{"op":"play","user":"kid","playlist":"mix"},{"op":"skip","user":"kid","listened":5},{"op":"skip","user":"kid","listened":5},{"op":"play","user":"mum","playlist":"mix"},{"op":"skip","user":"mum","listened":5},{"op":"end","user":"mum"}], expected: ["track t1 \"A\" by X (1:40)","track t2 \"B\" by X (1:40)","track t3 \"C\" by Y (1:40)","mum joined (family home)","kid joined (family home)","mum created mix (3 tracks)","mum: now playing t1 \"A\" (X)","mum: skipped t1 after 10 s (not counted); now playing t2 \"B\" (X)","mum: skipped t2 after 40 s (counted); now playing t3 \"C\" (Y)","kid: now playing t1 \"A\" (X)","kid: skipped t1 after 5 s (not counted); now playing t2 \"B\" (X)","refused: kid has no skips left (family home: 3 shared)","mum: now playing t1 \"A\" (X)","refused: mum has no skips left (family home: 3 shared)","mum: t1 played; now playing t2 \"B\" (X)"], why: "A FamilyTier keeps its skip counter in a shared plan, so one member's skips use up the others' and starting a playlist does not refill them." },
      { name: "different plans do not share", kind: 'edge', input: [{"op":"track","id":"t1","title":"A","artist":"X","secs":100},{"op":"track","id":"t2","title":"B","artist":"X","secs":100},{"op":"user","name":"a","tier":"family","plan":"p1"},{"op":"user","name":"b","tier":"family","plan":"p2"},{"op":"playlist","user":"a","name":"m","tracks":["t1","t2"]},{"op":"play","user":"a","playlist":"m"},{"op":"skip","user":"a","listened":1},{"op":"play","user":"a","playlist":"m"},{"op":"skip","user":"a","listened":1},{"op":"play","user":"a","playlist":"m"},{"op":"skip","user":"a","listened":1},{"op":"play","user":"a","playlist":"m"},{"op":"skip","user":"a","listened":1},{"op":"play","user":"b","playlist":"m"},{"op":"skip","user":"b","listened":1}], expected: ["track t1 \"A\" by X (1:40)","track t2 \"B\" by X (1:40)","a joined (family p1)","b joined (family p2)","a created m (2 tracks)","a: now playing t1 \"A\" (X)","a: skipped t1 after 1 s (not counted); now playing t2 \"B\" (X)","a: now playing t1 \"A\" (X)","a: skipped t1 after 1 s (not counted); now playing t2 \"B\" (X)","a: now playing t1 \"A\" (X)","a: skipped t1 after 1 s (not counted); now playing t2 \"B\" (X)","a: now playing t1 \"A\" (X)","refused: a has no skips left (family p1: 3 shared)","b: now playing t1 \"A\" (X)","b: skipped t1 after 1 s (not counted); now playing t2 \"B\" (X)"], why: "Each family plan has its own pool." },
    ],
    invalid: [
      { name: "a family user without a plan", input: [{"op":"user","name":"a","tier":"family"}], error: "needs a plan", why: "A family tier is meaningless without the plan it shares." },
    ],
  },
};
