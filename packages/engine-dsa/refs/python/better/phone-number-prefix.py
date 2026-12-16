from typing import Any, List, Optional

def solve(numbers: List[str]) -> bool:
    srt = sorted(numbers)
    for i in range(len(srt) - 1):
        if srt[i + 1].startswith(srt[i]):
            return False
    return True
