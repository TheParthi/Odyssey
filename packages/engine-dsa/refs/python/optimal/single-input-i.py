import re


def parse_int(s):
    m = re.match(r'\s*([+-]?)(\d+)', s)
    if not m:
        return None
    v = int(m.group(2))
    return -v if m.group(1) == '-' else v


def solve(line: str) -> str:
    value = parse_int(line)
    printed = 'NaN' if value is None else str(value + 0)
    return printed
