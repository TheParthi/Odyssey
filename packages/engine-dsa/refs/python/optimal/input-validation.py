import re


def solve(text: str) -> str:
    t = text.strip()
    if not re.fullmatch(r'[+-]?[0-9]+', t):
        return 'Invalid'
    value = int(t)
    if value < -100 or value > 100:
        return 'Invalid'
    return 'Valid'
