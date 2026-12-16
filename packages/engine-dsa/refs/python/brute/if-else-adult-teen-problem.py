from typing import Any, List, Optional


def solve(age: int) -> str:
    label = "Teen"
    for year in range(age + 1):
        if year == 18:
            label = "Adult"
    return label
