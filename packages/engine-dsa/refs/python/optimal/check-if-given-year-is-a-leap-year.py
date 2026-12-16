from typing import Any, List, Optional

def solve(year: int) -> str:
    leap = (year % 4 == 0 and year % 100 != 0) or year % 400 == 0
    return "Yes" if leap else "No"
