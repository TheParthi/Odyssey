from typing import Any, List, Optional

def solve(words: List[str], s: str) -> str:
    n = len(s)
    bold = [False] * n
    for i in range(n):
        for w in words:
            if s.startswith(w, i):
                for j in range(i, i + len(w)):
                    bold[j] = True
    out = ''
    for i in range(n):
        if bold[i] and (i == 0 or not bold[i - 1]):
            out += '<b>'
        out += s[i]
        if bold[i] and (i == n - 1 or not bold[i + 1]):
            out += '</b>'
    return out
