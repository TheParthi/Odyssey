"""One typed line, read into its parts: park plate=KA-01 size=M

A value can be a word, a number, "text with spaces", a list [a, b] or a group {name: value}.
"""
import re


class _Reader:
    def __init__(self, text):
        self.text = text
        self.at = 0

    def more(self):
        while self.at < len(self.text) and self.text[self.at].isspace():
            self.at += 1
        return self.at < len(self.text)

    def next(self, c):
        if not self.more() or self.text[self.at] != c:
            return False
        self.at += 1
        return True

    def expect(self, c):
        if not self.next(c):
            raise ValueError(f"Expected {c} in: {self.text}")

    def word(self, stops=""):
        if self.next('"'):
            return self.quoted()
        start = self.at
        while self.at < len(self.text) and not self.text[self.at].isspace() and self.text[self.at] not in stops:
            self.at += 1
        return self.text[start:self.at]

    def quoted(self):
        out = ""
        while self.at < len(self.text) and self.text[self.at] != '"':
            c = self.text[self.at]
            self.at += 1
            if c == "\\" and self.at < len(self.text):
                c = self.text[self.at]
                self.at += 1
                if c == "n":
                    c = "\n"
            out += c
        if self.at >= len(self.text):
            raise ValueError(f'A closing " is missing in: {self.text}')
        self.at += 1
        return out

    def value(self, stops=""):
        if self.next("["):
            items = []
            while not self.next("]"):
                items.append(self.value(",]"))
                if not self.next(","):
                    self.expect("]")
                    break
            return items
        if self.next("{"):
            group = {}
            while not self.next("}"):
                self.more()
                name = self.word(":}")
                self.expect(":")
                group[name] = self.value(",}")
                if not self.next(","):
                    self.expect("}")
                    break
            return group
        is_text = self.more() and self.text[self.at] == '"'
        w = self.word(stops)
        if is_text:
            return w
        if w == "":
            raise ValueError(f"A value is missing in: {self.text}")
        if w in ("true", "false", "null"):
            return {"true": True, "false": False, "null": None}[w]
        if re.fullmatch(r"-?[0-9]+", w):
            return int(w)
        if re.fullmatch(r"-?[0-9]+(\.[0-9]+)?([eE][-+]?[0-9]+)?", w):
            return float(w)
        return w


class Command(dict):
    """The parts of a line by name: command["plate"]. The first word is command["op"]."""

    def __missing__(self, name):
        raise ValueError(f"Type a value for {name}, like {name}=...")


def read_command(line):
    r = _Reader(line)
    command = Command(op=r.word())
    while r.more():
        name = r.word("=")
        r.expect("=")
        command[name] = r.value()
    return command
