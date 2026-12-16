from typing import Any, List, Optional

def solve(temperatures: List[int]) -> List[int]:
    n = len(temperatures)
    wait = [0] * n
    for i in range(n):
        for j in range(i + 1, n):
            if temperatures[j] > temperatures[i]:
                wait[i] = j - i
                break
    return wait
