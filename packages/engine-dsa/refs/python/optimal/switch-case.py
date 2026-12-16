from typing import Any, List, Optional

def solve(day: int) -> str:
    names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    if day < 1 or day > 7:
        return 'Invalid'
    return names[day - 1]
