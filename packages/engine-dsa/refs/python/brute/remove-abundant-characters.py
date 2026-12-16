from typing import Any, List, Optional

def solve(s: str, k: int) -> str:
    out = ''
    for i in range(len(s)):
        count = 0
        for j in range(len(s)):
            if s[j] == s[i]:
                count += 1
        if count < k:
            out += s[i]
    return out
