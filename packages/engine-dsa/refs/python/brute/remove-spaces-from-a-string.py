from typing import Any, List, Optional


def solve(str: str) -> str:
    s = str
    at = s.find(' ')
    while at != -1:
        s = s[:at] + s[at + 1:]
        at = s.find(' ')
    return s
