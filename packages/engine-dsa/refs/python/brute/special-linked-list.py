from typing import Any, List, Optional

def solve(values: List[int], val: int) -> List[int]:
    small = []
    big = []
    for value in values:
        if value < val:
            small.append(value)
        else:
            big.append(value)
    return small + big
