from typing import List


def solve(height: int, width: int, tree: List[int], squirrel: List[int], nuts: List[List[int]]) -> int:
    total = 0
    gain = float('-inf')
    for r, c in nuts:
        to_tree = abs(r - tree[0]) + abs(c - tree[1])
        to_sq = abs(r - squirrel[0]) + abs(c - squirrel[1])
        total += 2 * to_tree
        gain = max(gain, to_tree - to_sq)
    return int(total - gain)
