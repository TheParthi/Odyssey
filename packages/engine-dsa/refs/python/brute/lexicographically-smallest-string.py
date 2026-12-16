from typing import Any, List, Optional


def solve(s: str) -> str:
    need = sorted(set(s))
    start = 0
    out = ''
    while need:
        for c in need:
            at = s.find(c, start)
            if at == -1:
                continue
            rest = s[at:]
            if all(x in rest for x in need):
                out += c
                need = [x for x in need if x != c]
                start = at + 1
                break
    return out
