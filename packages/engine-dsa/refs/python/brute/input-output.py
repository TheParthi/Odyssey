from typing import Any, List, Optional


def solve(line: str) -> str:
    neg = False
    i = 0
    if line[0] == '-':
        neg = True
        i = 1
    value = 0
    while i < len(line):
        value = value * 10 + (ord(line[i]) - 48)
        i += 1
    if neg:
        value = -value
    printed = str(value)
    return printed
