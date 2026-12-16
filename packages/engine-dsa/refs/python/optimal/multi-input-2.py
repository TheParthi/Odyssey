import re


def parse_int(s):
    m = re.match(r'\s*([+-]?)(\d+)', s)
    if not m:
        return None
    v = int(m.group(2))
    return -v if m.group(1) == '-' else v


def solve(stdin: str) -> str:
    lines = stdin.split('\n')
    name = lines[0]
    age = parse_int(lines[1]) if len(lines) > 1 else None
    printed = name + '\n' + ('NaN' if age is None else str(age))
    return printed
