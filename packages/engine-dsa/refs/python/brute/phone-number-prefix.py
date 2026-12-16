from typing import Any, List, Optional

def solve(numbers: List[str]) -> bool:
    for i in range(len(numbers)):
        for j in range(len(numbers)):
            if i != j and numbers[j].startswith(numbers[i]):
                return False
    return True
