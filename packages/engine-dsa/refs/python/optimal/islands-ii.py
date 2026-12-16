from typing import Any, List, Optional

def solve(rows: int, cols: int, ops: List[List[int]]) -> List[int]:
    parent = [-1] * (rows * cols)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    answer = []
    count = 0
    for r, c in ops:
        cid = r * cols + c
        if parent[cid] == -1:
            parent[cid] = cid
            count += 1
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if y < 0 or x < 0 or y >= rows or x >= cols or parent[y * cols + x] == -1:
                    continue
                a, b = find(cid), find(y * cols + x)
                if a != b:
                    parent[b] = a
                    count -= 1
        answer.append(count)
    return answer
