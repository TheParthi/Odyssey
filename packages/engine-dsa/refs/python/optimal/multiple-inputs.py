import re


def parse_int(s):
    m = re.match(r'\s*([+-]?)(\d+)', s)
    if not m:
        return None
    v = int(m.group(2))
    return -v if m.group(1) == '-' else v


def solve(stdin: str) -> str:
    tokens = stdin.split()
    name = tokens[0] if tokens else ''
    age = parse_int(tokens[1]) if len(tokens) > 1 else None
    printed = name + '\n' + ('NaN' if age is None else str(age))
    return printed
