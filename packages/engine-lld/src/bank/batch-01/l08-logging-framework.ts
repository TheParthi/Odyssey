import { lldCredit, t, type LldProblem } from '../types.js';

export type LogOp =
  | { readonly op: 'level'; readonly logger: string; readonly level: string }
  | { readonly op: 'appender'; readonly logger: string; readonly name: string; readonly format: 'plain' | 'json'; readonly min?: string }
  | { readonly op: 'break'; readonly appender: string }
  | { readonly op: 'log'; readonly logger: string; readonly level: string; readonly msg: string };

const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'] as const;
type Level = (typeof LEVELS)[number];

function parseLevel(s: string): Level {
  const found = LEVELS.find((l) => l === s);
  if (found === undefined) throw new Error(`Unknown level ${s}`);
  return found;
}
const rank = (l: Level): number => LEVELS.indexOf(l);

interface LogRecord {
  readonly level: Level;
  readonly logger: string;
  readonly msg: string;
}

interface Formatter {
  format(r: LogRecord): string;
}

class PlainFormatter implements Formatter {
  format(r: LogRecord): string {
    return `[${r.level}] ${r.logger === '' ? 'root' : r.logger}: ${r.msg}`;
  }
}

class JsonFormatter implements Formatter {
  format(r: LogRecord): string {
    return JSON.stringify({ level: r.level, logger: r.logger, msg: r.msg });
  }
}

class Appender {
  failing = false;
  constructor(readonly name: string, private readonly formatter: Formatter, private readonly min: Level) {}
  /** Writes one record. A broken destination reports failure instead of throwing into the caller. */
  append(r: LogRecord): string | null {
    if (rank(r.level) < rank(this.min)) return null;
    if (this.failing) return `${this.name}: FAILED`;
    return `${this.name}: ${this.formatter.format(r)}`;
  }
}

class Logger {
  level: Level | null = null;
  readonly appenders: Appender[] = [];
  constructor(readonly name: string, readonly parent: Logger | null) {}

  effectiveLevel(): Level {
    for (let l: Logger | null = this; l !== null; l = l.parent) if (l.level !== null) return l.level;
    return 'INFO';
  }
  log(level: Level, msg: string): string {
    const threshold = this.effectiveLevel();
    if (rank(level) < rank(threshold)) return `dropped (below ${threshold})`;
    const record: LogRecord = { level, logger: this.name, msg };
    const out: string[] = [];
    // Own appenders first, then each ancestor's: a record travels up the hierarchy.
    for (let l: Logger | null = this; l !== null; l = l.parent) {
      for (const a of l.appenders) {
        const line = a.append(record);
        if (line !== null) out.push(line);
      }
    }
    return out.length === 0 ? 'no appender wrote it' : out.join('; ');
  }
}

class LoggerRegistry {
  private readonly loggers = new Map<string, Logger>([['', new Logger('', null)]]);
  private readonly appenderNames = new Map<string, Appender>();

  get(name: string): Logger {
    const existing = this.loggers.get(name);
    if (existing !== undefined) return existing;
    if (name.split('.').some((part) => part === '')) throw new Error(`Invalid logger name "${name}"`);
    const cut = name.lastIndexOf('.');
    const logger = new Logger(name, this.get(cut === -1 ? '' : name.slice(0, cut)));
    this.loggers.set(name, logger);
    return logger;
  }
  addAppender(logger: string, appender: Appender): void {
    if (this.appenderNames.has(appender.name)) throw new Error(`Appender ${appender.name} already exists`);
    this.appenderNames.set(appender.name, appender);
    this.get(logger).appenders.push(appender);
  }
  appender(name: string): Appender {
    const a = this.appenderNames.get(name);
    if (a === undefined) throw new Error(`Unknown appender ${name}`);
    return a;
  }
}

function simulate(ops: ReadonlyArray<LogOp>): string[] {
  const reg = new LoggerRegistry();
  return ops.map((o) => {
    switch (o.op) {
      case 'level':
        reg.get(o.logger).level = parseLevel(o.level);
        return `${o.logger === '' ? 'root' : o.logger} level ${o.level}`;
      case 'appender': {
        const f: Formatter = o.format === 'json' ? new JsonFormatter() : new PlainFormatter();
        reg.addAppender(o.logger, new Appender(o.name, f, parseLevel(o.min ?? 'DEBUG')));
        return `appender ${o.name}`;
      }
      case 'break':
        reg.appender(o.appender).failing = true;
        return `${o.appender} broken`;
      case 'log':
        return reg.get(o.logger).log(parseLevel(o.level), o.msg);
    }
  });
}

const source = { number: 8, title: 'Logging Framework', level: 'Beginner', origin: 'owner-brief' } as const;
const setup: ReadonlyArray<LogOp> = [
  { op: 'appender', logger: '', name: 'console', format: 'plain' },
  { op: 'appender', logger: 'app.db', name: 'dbfile', format: 'json' },
];
const setupOut = ['appender console', 'appender dbfile'];

export const l08: LldProblem<ReadonlyArray<LogOp>, string[]> = {
  id: 'lld-08',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — Logging Framework', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/logging-framework.md' },
    { label: 'techinterview.org — LLD logging framework', url: 'https://techinterview.org/lld-logging-framework/' },
  ]),
  statement:
    'Design a logging library: code logs messages at a level through named loggers arranged in a dot-separated hierarchy (app, app.db). Each logger has an optional level that children inherit; appenders attached to any logger receive records from it and its descendants, each with its own format and minimum level. A broken appender must never crash the application.',
  functional: ['Log at DEBUG, INFO, WARN or ERROR through a named logger.', 'Level threshold inherited from the nearest ancestor that sets one (root default INFO).', 'Appenders with their own format (plain/JSON) and minimum level; records travel up the hierarchy.', 'A failing appender reports failure; others still write.'],
  nonFunctional: ['Logging never throws into application code because of a destination.', 'New formats and destinations without changing Logger.', 'Cheap when a message is below the threshold.'],
  clarifying: [
    { question: 'Do child loggers also write to their parents’ appenders?', assumption: 'Yes (additivity), own appenders first.' },
    { question: 'Default level?', assumption: 'INFO at the root.' },
    { question: 'Async writing?', assumption: 'Synchronous here; async is an extension.' },
  ],
  entities: [
    { name: 'LoggerRegistry', responsibility: 'Creates loggers on demand with the right parent; names appenders.' },
    { name: 'Logger', responsibility: 'Filters by effective level and passes records up the hierarchy.' },
    { name: 'Appender', responsibility: 'One destination with a minimum level and a formatter.' },
    { name: 'Formatter', responsibility: 'Turns a record into text.' },
    { name: 'PlainFormatter', responsibility: 'Human-readable lines.' },
    { name: 'JsonFormatter', responsibility: 'Machine-readable lines.' },
  ],
  relationships: [
    { from: 'LoggerRegistry', to: 'Logger', kind: 'composition', multiplicity: '1 → 1..*', why: 'Loggers are created and cached by the registry.' },
    { from: 'Logger', to: 'Appender', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Appenders are attached to loggers.' },
    { from: 'Appender', to: 'Formatter', kind: 'association', multiplicity: '1 → 1', why: 'Each destination chooses its format.' },
    { from: 'PlainFormatter', to: 'Formatter', kind: 'realization', multiplicity: '', why: 'One format.' },
    { from: 'JsonFormatter', to: 'Formatter', kind: 'realization', multiplicity: '', why: 'Another format.' },
  ],
  model: {
    types: [
      t('reg', 'LoggerRegistry', 'class', ['get:registry', 'addAppender:registry', 'appender:registry'], [['loggers', 'log']]),
      t('log', 'Logger', 'class', ['effectiveLevel:filtering', 'log:filtering'], [['appenders', 'app']]),
      t('app', 'Appender', 'class', ['append:output'], [['formatter', 'fmt']]),
      t('fmt', 'Formatter', 'interface', ['format:format']),
      t('plain', 'PlainFormatter', 'class', ['format:format'], [], ['fmt']),
      t('json', 'JsonFormatter', 'class', ['format:format'], [], ['fmt']),
    ],
  },
  patterns: [
    { name: 'Chain of Responsibility', where: 'Logger → parent → … → root', why: 'A record is offered to each level of the hierarchy in turn; each decides what to do with it.' },
    { name: 'Strategy', where: 'Formatter', why: 'The same record can be rendered plain or as JSON without the appender knowing how.' },
    { name: 'Registry (flyweight-like caching)', where: 'LoggerRegistry.get', why: 'The same name always returns the same logger, so configuration set once applies everywhere.' },
  ],
  simulate,
  code: [
    { src: "const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'] as const;", what: 'Levels in order of severity.', why: 'Comparing positions is how thresholds work.', how: 'rank() returns the index.' },
    { src: 'if (this.failing) return `${this.name}: FAILED`;', what: 'A broken destination reports instead of throwing.', why: 'Logging is a side concern; it must not take the application down.', how: 'Other appenders continue in the same loop.' },
    { src: 'for (let l: Logger | null = this; l !== null; l = l.parent) if (l.level !== null) return l.level;', what: 'Effective level: nearest ancestor that set one.', why: 'Configure “app” once and every app.* logger follows.', how: 'Walks up to the root; INFO if none set.' },
    { src: 'if (rank(level) < rank(threshold)) return `dropped (below ${threshold})`;', what: 'Cheap early exit for filtered messages.', why: 'Most DEBUG calls in production should cost almost nothing.', how: 'No record is built when dropped.' },
    { src: '// Own appenders first, then each ancestor\'s: a record travels up the hierarchy.', what: 'Additivity.', why: 'A root console appender sees everything; a db file sees only db logs.', how: 'Same parent walk as the level lookup.' },
    { src: "const logger = new Logger(name, this.get(cut === -1 ? '' : name.slice(0, cut)));", what: 'Parents are created on demand.', why: '“app.db.pool” needs “app.db” and “app” to exist for inheritance.', how: 'Recursive get() up to the root.' },
  ],
  sample: [...setup, { op: 'log', logger: 'app.db', level: 'WARN', msg: 'slow query' }],
  cases: [
    { name: 'hierarchy and formats', kind: 'example', input: [...setup, { op: 'log', logger: 'app.db', level: 'WARN', msg: 'slow query' }, { op: 'log', logger: 'app', level: 'INFO', msg: 'started' }], expected: [...setupOut, 'dbfile: {"level":"WARN","logger":"app.db","msg":"slow query"}; console: [WARN] app.db: slow query', 'console: [INFO] app: started'], why: 'Own appender first, then the root’s.' },
    { name: 'threshold inheritance', kind: 'edge', input: [...setup, { op: 'log', logger: 'app.db', level: 'DEBUG', msg: 'x' }, { op: 'level', logger: 'app', level: 'WARN' }, { op: 'log', logger: 'app.db.pool', level: 'INFO', msg: 'hi' }, { op: 'level', logger: 'app.db', level: 'DEBUG' }, { op: 'log', logger: 'app.db', level: 'DEBUG', msg: 'x' }], expected: [...setupOut, 'dropped (below INFO)', 'app level WARN', 'dropped (below WARN)', 'app.db level DEBUG', 'dbfile: {"level":"DEBUG","logger":"app.db","msg":"x"}; console: [DEBUG] app.db: x'], why: 'Nearest ancestor with a level wins.' },
    { name: 'broken appender and appender minimum', kind: 'failure', input: [...setup, { op: 'appender', logger: 'app', name: 'alerts', format: 'plain', min: 'ERROR' }, { op: 'log', logger: 'app', level: 'WARN', msg: 'w' }, { op: 'break', appender: 'console' }, { op: 'log', logger: 'app', level: 'ERROR', msg: 'boom' }], expected: [...setupOut, 'appender alerts', 'console: [WARN] app: w', 'console broken', 'alerts: [ERROR] app: boom; console: FAILED'], why: 'Failures stay contained; per-appender minimums apply.' },
  ],
  invalid: [
    { name: 'unknown level', input: [{ op: 'log', logger: 'app', level: 'TRACE', msg: 'x' }], error: 'Unknown level', why: 'Only the four levels exist.' },
    { name: 'bad logger name', input: [{ op: 'log', logger: 'app..db', level: 'INFO', msg: 'x' }], error: 'Invalid logger name', why: 'Empty segments break the hierarchy.' },
    { name: 'duplicate appender', input: [...setup, { op: 'appender', logger: 'x', name: 'console', format: 'plain' }], error: 'already exists', why: 'Appender names identify destinations.' },
  ],
  edgeCases: ['Logging through a logger that was never configured.', 'A record exactly at the threshold (kept).', 'No appenders anywhere.', 'A deep name whose parents do not exist yet.'],
  extensions: ['Asynchronous appender with a bounded queue and a drop policy.', 'Rolling file appender by size or day.', 'Structured context (request id) attached to every record.'],
  alternatives: [
    { name: 'One global logger with a level', tradeoff: 'Simple; cannot quiet a noisy module without silencing everything.' },
    { name: 'Appenders filter by logger prefix instead of hierarchy', tradeoff: 'Flat configuration; inheritance of levels is lost.' },
  ],
  tradeoffs: [
    { decision: 'Additivity', chose: 'Always on', gaveUp: 'Stopping propagation per logger (a flag in many real libraries).' },
    { decision: 'Writing', chose: 'Synchronous', gaveUp: 'Throughput under heavy logging.' },
  ],
  hints: ['How would you silence DEBUG for the database code only?', 'What happens to a record after its own logger has handled it?', 'Named loggers with parent links; level = nearest set ancestor; appenders along the parent chain; formatter as a strategy; failures contained.'],
  rubric: [
    { dimension: 'Hierarchy', weak: 'Flat.', solid: 'Named loggers.', strong: 'Inherited levels and additive appenders.' },
    { dimension: 'Extensibility', weak: 'Formats hard-coded.', solid: 'Formatter interface.', strong: 'Formatter and destination independent.' },
    { dimension: 'Robustness', weak: 'Appender errors propagate.', solid: 'Caught.', strong: 'Contained and reported, others continue.' },
    { dimension: 'Performance', weak: 'Formats before filtering.', solid: 'Filters first.', strong: 'Filters first and explains why.' },
  ],
  requirementChanges: [
    { change: 'Each record must carry the current request id.', impact: 'Records gain context; formatters print it.', response: 'A context map attached to LogRecord from a per-request scope; formatters include it.' },
    { change: 'Logs must not block requests.', impact: 'Writing becomes asynchronous.', response: 'An AsyncAppender decorating any appender with a bounded queue and a background writer.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Root INFO, app WARN, nothing on app.db. Is app.db INFO written?', options: ['Yes', 'No'], answer: 1, why: 'app.db inherits WARN from app.' },
    { competency: 'conceptual', prompt: 'Why must a failing appender not throw?', answer: 'Logging is a side concern; an exception from a full disk would crash the business operation that was only trying to log.', why: 'Containment of failures.' },
  ],
};
