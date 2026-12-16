from typing import Any, List, Optional

def solve(s: str) -> str:
    is_op = lambda t: len(t) == 1 and t in '+-*/^'
    parts = list(s)
    while len(parts) > 1:
        k = len(parts) - 1
        while not is_op(parts[k]):
            k -= 1
        parts[k:k + 3] = ['(' + parts[k + 1] + parts[k] + parts[k + 2] + ')']
    return parts[0] if parts else ''
