from typing import Any, List, Optional

def solve(temperatures: List[int]) -> List[int]:
    n = len(temperatures)
    wait = [0] * n
    stack = []
    for i in range(n):
        while stack and temperatures[stack[-1]] < temperatures[i]:
            top = stack.pop()
            wait[top] = i - top
        stack.append(i)
    return wait
