from typing import Any, List, Optional
import sys

def solve(root: int, children: List[List[int]]) -> List[str]:
    sys.setrecursionlimit(10000)
    logs = []
    state = {"active": 0, "deepest": 0}

    def visit(u, depth):
        if u == -1:
            return
        state["active"] += 1
        state["deepest"] = max(state["deepest"], state["active"])
        logs.append(f"ENTER {u} {depth}")
        visit(children[u][0], depth + 1)
        visit(children[u][1], depth + 1)
        logs.append(f"EXIT {u} {depth}")
        state["active"] -= 1

    visit(root, 0)
    logs.append(f"DEPTH {state['deepest']}")
    return logs
