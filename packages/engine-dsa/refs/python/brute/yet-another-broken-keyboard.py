from typing import Any, List, Optional

def solve(s: str, keys: List[str]) -> int:
    ok = set(keys)
    count = 0
    for i in range(len(s)):
        for j in range(i, len(s)):
            typeable = True
            for p in range(i, j + 1):
                if s[p] not in ok:
                    typeable = False
            if typeable:
                count += 1
    return count
