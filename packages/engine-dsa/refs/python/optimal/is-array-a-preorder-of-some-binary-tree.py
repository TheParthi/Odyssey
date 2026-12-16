from typing import Any, List, Optional


def solve(nodes: List[List[int]]) -> bool:
    stack = []
    for node_id, parent in nodes:
        while stack and stack[-1] != parent:
            stack.pop()
        if not stack and parent != -1:
            return False
        stack.append(node_id)
    return True
