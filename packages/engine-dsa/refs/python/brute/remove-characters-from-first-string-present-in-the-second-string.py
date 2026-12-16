from typing import Any, List, Optional


def solve(str1: str, str2: str) -> str:
    result = []
    for c in str1:
        found = False
        for d in str2:
            if c == d:
                found = True
                break
        if not found:
            result.append(c)
    return ''.join(result)
