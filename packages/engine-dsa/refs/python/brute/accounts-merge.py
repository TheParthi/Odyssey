from typing import Any, List, Optional
import functools

def solve(accounts: List[List[str]]) -> List[List[str]]:
    groups = [[a[0], set(a[1:])] for a in accounts]
    changed = True
    while changed:
        changed = False
        i = 0
        while i < len(groups):
            j = len(groups) - 1
            while j > i:
                if any(e in groups[i][1] for e in groups[j][1]):
                    groups[i][1] |= groups[j][1]
                    del groups[j]
                    changed = True
                j -= 1
            i += 1
    out = [[name] + sorted(emails) for name, emails in groups]
    out.sort(key=lambda r: (r[0], r[1]))
    return out
