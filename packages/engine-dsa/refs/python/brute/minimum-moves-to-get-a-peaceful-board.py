from typing import Any, List, Optional

def solve(rooks: List[List[int]]) -> int:
    n = len(rooks)
    moves = 0
    for axis in range(2):
        used = [False] * n
        for target in range(n):
            pick = -1
            for i in range(n):
                if not used[i] and (pick == -1 or rooks[i][axis] < rooks[pick][axis]):
                    pick = i
            used[pick] = True
            moves += abs(rooks[pick][axis] - target)
    return moves
