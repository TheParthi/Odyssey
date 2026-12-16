from typing import List


def solve(ships: List[List[int]], topRight: List[int], bottomLeft: List[int]) -> int:
    def has(tr, bl):
        return any(bl[0] <= x <= tr[0] and bl[1] <= y <= tr[1] for x, y in ships)

    def count(tr, bl):
        if bl[0] > tr[0] or bl[1] > tr[1]:
            return 0
        if not has(tr, bl):
            return 0
        if tr[0] == bl[0] and tr[1] == bl[1]:
            return 1
        mx = (tr[0] + bl[0]) // 2
        my = (tr[1] + bl[1]) // 2
        return (count([mx, my], bl) + count([tr[0], my], [mx + 1, bl[1]])
                + count([mx, tr[1]], [bl[0], my + 1]) + count(tr, [mx + 1, my + 1]))

    return count(topRight, bottomLeft)
