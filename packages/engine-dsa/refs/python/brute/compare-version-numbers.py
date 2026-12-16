from typing import Any, List, Optional


def solve(version1: str, version2: str) -> int:
    a = [int(x) for x in version1.split('.')]
    b = [int(x) for x in version2.split('.')]
    for k in range(max(len(a), len(b))):
        x = a[k] if k < len(a) else 0
        y = b[k] if k < len(b) else 0
        if x < y:
            return -1
        if x > y:
            return 1
    return 0
