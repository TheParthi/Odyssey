from typing import Any, List, Optional


def solve(year: int) -> str:
    if year % 400 == 0:
        return "Yes"
    if year % 100 == 0:
        return "No"
    if year % 4 == 0:
        return "Yes"
    return "No"
