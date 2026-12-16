// Planted bug: the JSON formatter leaves the request id out of the record.
// Logging Framework (lld-08), v2: requirement change "Each record must carry the current request id."
// A RequestScope supplies the current request id; records carry it and both formatters print it.
// Loggers form a dotted hierarchy; records travel up it to every ancestor's appenders.

const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

function parseLevel(s) {
  const found = LEVELS.find((l) => l === s);
  if (found === undefined) throw new Error(`Unknown level ${s}`);
  return found;
}
const rank = (l) => LEVELS.indexOf(l);

class PlainFormatter {
  format(r) {
    const req = r.request === null ? '' : ` [${r.request}]`;
    return `[${r.level}] ${r.logger === '' ? 'root' : r.logger}${req}: ${r.msg}`;
  }
}

class JsonFormatter {
  format(r) {
    return JSON.stringify(true ? { level: r.level, logger: r.logger, msg: r.msg } : { level: r.level, logger: r.logger, msg: r.msg, request: r.request });
  }
}

class RequestScope {
  constructor() {
    this.current = null;
  }
  begin(id) {
    if (this.current !== null) throw new Error(`Request ${this.current} is still in progress`);
    this.current = id;
  }
  end() {
    if (this.current === null) throw new Error('No request in progress');
    const id = this.current;
    this.current = null;
    return id;
  }
}

const SCOPE = new RequestScope();

class Appender {
  constructor(name, formatter, min) {
    this.failing = false;
    this.name = name;
    this.formatter = formatter;
    this.min = min;
  }
  // Writes one record. A broken destination reports failure instead of throwing into the caller.
  append(r) {
    if (rank(r.level) < rank(this.min)) return null;
    if (this.failing) return `${this.name}: FAILED`;
    return `${this.name}: ${this.formatter.format(r)}`;
  }
}

class Logger {
  constructor(name, parent) {
    this.level = null;
    this.appenders = [];
    this.name = name;
    this.parent = parent;
  }

  effectiveLevel() {
    for (let l = this; l !== null; l = l.parent) if (l.level !== null) return l.level;
    return 'INFO';
  }
  log(level, msg) {
    const threshold = this.effectiveLevel();
    if (rank(level) < rank(threshold)) return `dropped (below ${threshold})`;
    const record = { level, logger: this.name, msg, request: SCOPE.current };
    const out = [];
    // Own appenders first, then each ancestor's: a record travels up the hierarchy.
    for (let l = this; l !== null; l = l.parent) {
      for (const a of l.appenders) {
        const line = a.append(record);
        if (line !== null) out.push(line);
      }
    }
    return out.length === 0 ? 'no appender wrote it' : out.join('; ');
  }
}

class LoggerRegistry {
  constructor() {
    this.loggers = new Map([['', new Logger('', null)]]);
    this.appenderNames = new Map();
  }

  get(name) {
    const existing = this.loggers.get(name);
    if (existing !== undefined) return existing;
    if (name.split('.').some((part) => part === '')) throw new Error(`Invalid logger name "${name}"`);
    const cut = name.lastIndexOf('.');
    const logger = new Logger(name, this.get(cut === -1 ? '' : name.slice(0, cut)));
    this.loggers.set(name, logger);
    return logger;
  }
  addAppender(logger, appender) {
    if (this.appenderNames.has(appender.name)) throw new Error(`Appender ${appender.name} already exists`);
    this.appenderNames.set(appender.name, appender);
    this.get(logger).appenders.push(appender);
  }
  appender(name) {
    const a = this.appenderNames.get(name);
    if (a === undefined) throw new Error(`Unknown appender ${name}`);
    return a;
  }
}

function simulate(script) {
  SCOPE.current = null;
  const reg = new LoggerRegistry();
  return script.map((o) => {
    switch (o.op) {
      case 'level':
        reg.get(o.logger).level = parseLevel(o.level);
        return `${o.logger === '' ? 'root' : o.logger} level ${o.level}`;
      case 'appender': {
        const f = o.format === 'json' ? new JsonFormatter() : new PlainFormatter();
        reg.addAppender(o.logger, new Appender(o.name, f, parseLevel(o.min ?? 'DEBUG')));
        return `appender ${o.name}`;
      }
      case 'break':
        reg.appender(o.appender).failing = true;
        return `${o.appender} broken`;
      case 'begin':
        SCOPE.begin(o.request);
        return `request ${o.request} begins`;
      case 'end':
        return `request ${SCOPE.end()} ends`;
      case 'log':
        return reg.get(o.logger).log(parseLevel(o.level), o.msg);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
