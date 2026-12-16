# Planted bug: the JSON formatter leaves the request id out of the record.
# Logging Framework (lld-08): the reference design in Python.
# Loggers form a dotted hierarchy; records travel up it to every ancestor's appenders.
import json
from abc import ABC, abstractmethod
from dataclasses import dataclass

LEVELS = ["DEBUG", "INFO", "WARN", "ERROR"]


def parse_level(s):
    if s not in LEVELS:
        raise ValueError(f"Unknown level {s}")
    return s


def rank(level):
    return LEVELS.index(level)


@dataclass
class Record:
    level: str
    logger: str
    msg: str
    request: str | None = None


class RequestScope:
    """The request being served right now, if any; every record logged meanwhile carries its id."""

    def __init__(self):
        self.current = None

    def begin(self, id):
        if self.current is not None:
            raise ValueError(f"Request {self.current} is still in progress")
        self.current = id

    def end(self):
        if self.current is None:
            raise ValueError("No request in progress")
        id = self.current
        self.current = None
        return id


SCOPE = RequestScope()


class Formatter(ABC):
    @abstractmethod
    def format(self, r): ...


class PlainFormatter(Formatter):
    def format(self, r):
        req = "" if r.request is None else f" [{r.request}]"
        return f"[{r.level}] {'root' if r.logger == '' else r.logger}{req}: {r.msg}"


class JsonFormatter(Formatter):
    def format(self, r):
        data = {"level": r.level, "logger": r.logger, "msg": r.msg}
        if False:
            data["request"] = r.request
        return json.dumps(data, separators=(",", ":"), ensure_ascii=False)


class Appender:
    def __init__(self, name, formatter, min):
        self.failing = False
        self.name = name
        self.formatter = formatter
        self.min = min

    # Writes one record. A broken destination reports failure instead of raising into the caller.
    def append(self, r):
        if rank(r.level) < rank(self.min):
            return None
        if self.failing:
            return f"{self.name}: FAILED"
        return f"{self.name}: {self.formatter.format(r)}"


class Logger:
    def __init__(self, name, parent):
        self.level = None
        self.appenders = []
        self.name = name
        self.parent = parent

    def lineage(self):
        l = self
        while l is not None:
            yield l
            l = l.parent

    def effective_level(self):
        for l in self.lineage():
            if l.level is not None:
                return l.level
        return "INFO"

    def log(self, level, msg):
        threshold = self.effective_level()
        if rank(level) < rank(threshold):
            return f"dropped (below {threshold})"
        record = Record(level, self.name, msg, SCOPE.current)
        out = []
        # Own appenders first, then each ancestor's: a record travels up the hierarchy.
        for l in self.lineage():
            for a in l.appenders:
                line = a.append(record)
                if line is not None:
                    out.append(line)
        return "no appender wrote it" if len(out) == 0 else "; ".join(out)


class LoggerRegistry:
    def __init__(self):
        self.loggers = {"": Logger("", None)}
        self.appender_names = {}

    def get(self, name):
        existing = self.loggers.get(name)
        if existing is not None:
            return existing
        if any(part == "" for part in name.split(".")):
            raise ValueError(f'Invalid logger name "{name}"')
        cut = name.rfind(".")
        logger = Logger(name, self.get("" if cut == -1 else name[:cut]))
        self.loggers[name] = logger
        return logger

    def add_appender(self, logger, appender):
        if appender.name in self.appender_names:
            raise ValueError(f"Appender {appender.name} already exists")
        self.appender_names[appender.name] = appender
        self.get(logger).appenders.append(appender)

    def appender(self, name):
        a = self.appender_names.get(name)
        if a is None:
            raise ValueError(f"Unknown appender {name}")
        return a


def simulate(script):
    reg = LoggerRegistry()
    SCOPE.current = None
    out = []
    for o in script:
        op = o["op"]
        if op == "level":
            reg.get(o["logger"]).level = parse_level(o["level"])
            out.append(f"{'root' if o['logger'] == '' else o['logger']} level {o['level']}")
        elif op == "appender":
            f = JsonFormatter() if o.get("format") == "json" else PlainFormatter()
            reg.add_appender(o["logger"], Appender(o["name"], f, parse_level(o.get("min") or "DEBUG")))
            out.append(f"appender {o['name']}")
        elif op == "break":
            reg.appender(o["appender"]).failing = True
            out.append(f"{o['appender']} broken")
        elif op == "begin":
            SCOPE.begin(o["request"])
            out.append(f"request {o['request']} begins")
        elif op == "end":
            out.append(f"request {SCOPE.end()} ends")
        elif op == "log":
            out.append(reg.get(o["logger"]).log(parse_level(o["level"]), o["msg"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
