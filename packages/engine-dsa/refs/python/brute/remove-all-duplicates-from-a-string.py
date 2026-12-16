from typing import Any, List, Optional

def solve(s: str) -> str:
    out = ''
    for i in range(len(s)):
        dup = False
        for j in range(i):
            if s[j] == s[i]:
                dup = True
                break
        if not dup:
            out += s[i]
    return out
