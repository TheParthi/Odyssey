from typing import Any, List, Optional

def solve(s1: str, s2: str) -> bool:
    m = len(s1)
    key = "".join(sorted(s1))
    for i in range(len(s2) - m + 1):
        if "".join(sorted(s2[i:i + m])) == key:
            return True
    return False
