from typing import Any, List, Optional

def solve(s: str) -> str:
    counts, parts = [], []
    cur, k = '', 0
    for c in s:
        if '0' <= c <= '9':
            k = k * 10 + int(c)
        elif c == '[':
            counts.append(k)
            parts.append(cur)
            cur, k = '', 0
        elif c == ']':
            cur = parts.pop() + cur * counts.pop()
        else:
            cur += c
    return cur
