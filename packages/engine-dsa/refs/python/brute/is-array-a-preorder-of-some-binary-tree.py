from typing import List


def solve(nodes: List[List[int]]) -> bool:
    parent_of = {}
    for node_id, parent in nodes:
        parent_of[node_id] = parent
    if nodes[0][1] != -1:
        return False
    for i in range(1, len(nodes)):
        want = nodes[i][1]
        walker = nodes[i - 1][0]
        while walker != -1 and walker != want:
            walker = parent_of.get(walker, -1)
        if walker == -1:
            return False
    return True
