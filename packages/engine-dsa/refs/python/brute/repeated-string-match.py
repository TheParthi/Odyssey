from typing import Any, List, Optional

def solve(a: str, b: str) -> int:
    limit = -(-len(b) // len(a)) + 1
    for k in range(1, limit + 1):
        text = a * k
        for start in range(len(text) - len(b) + 1):
            if text[start:start + len(b)] == b:
                return k
    return -1
