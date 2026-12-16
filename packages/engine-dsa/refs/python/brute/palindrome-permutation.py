from typing import Any, List, Optional


def solve(s: str) -> bool:
    odd = 0
    for i in range(len(s)):
        if s.index(s[i]) == i:
            count = 0
            for j in range(len(s)):
                if s[j] == s[i]:
                    count += 1
            if count % 2 == 1:
                odd += 1
    return odd <= 1
