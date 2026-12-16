from typing import Any, List, Optional


def solve(day: int) -> str:
    names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    for k in range(1, 8):
        if k == day:
            return names[k - 1]
    return 'Invalid'
