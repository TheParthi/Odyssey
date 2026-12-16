from typing import Any, List, Optional

def solve(s: str) -> int:
    lst = []
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            sub = s[i:j]
            if sub not in lst:
                lst.append(sub)
    return len(lst)
