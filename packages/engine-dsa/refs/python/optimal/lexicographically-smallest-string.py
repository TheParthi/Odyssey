from typing import Any, List, Optional

def solve(s: str) -> str:
    last = {}
    for i, ch in enumerate(s):
        last[ch] = i
    stack = []
    seen = set()
    for i, c in enumerate(s):
        if c in seen:
            continue
        while stack and stack[-1] > c and last[stack[-1]] > i:
            seen.discard(stack.pop())
        stack.append(c)
        seen.add(c)
    return "".join(stack)
