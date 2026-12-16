from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[str]:
    lines = []
    for i in range(n):
        row = []
        for j in range(n):
            bit = 0
            for e in edges:
                if e[0] == i and e[1] == j:
                    bit = 1
            row.append(str(bit))
        lines.append(" ".join(row))
    for i in range(n):
        text = str(i) + ":"
        for j in range(n):
            for e in edges:
                if e[0] == i and e[1] == j:
                    text += " " + str(j)
        lines.append(text)
    return lines
