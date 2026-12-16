from typing import Any, List, Optional


def solve(expr: str) -> str:
    s = expr
    close = s.find(')')
    while close != -1:
        open_at = s.rfind('(', 0, close)
        inner = s[open_at + 1:close]
        if open_at > 0 and s[open_at - 1] == '-':
            inner = ''.join('-' if ch == '+' else '+' if ch == '-' else ch for ch in inner)
        s = s[:open_at] + inner + s[close + 1:]
        close = s.find(')')
    return s
