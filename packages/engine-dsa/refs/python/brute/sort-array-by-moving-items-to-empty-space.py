from typing import Any, List, Optional


def _count_moves(nums, s):
    n = len(nums)
    arr = list(nums)
    home = (n - s) % n
    moves = 0
    hole = arr.index(0)
    j = 0
    while j < n:
        if hole != home:
            want = (hole + s) % n
            frm = arr.index(want)
            arr[hole] = want
            arr[frm] = 0
            hole = frm
            moves += 1
        elif arr[j] != (j + s) % n:
            arr[hole] = arr[j]
            arr[j] = 0
            hole = j
            moves += 1
        else:
            j += 1
    return moves


def solve(nums: List[int]) -> int:
    return min(_count_moves(nums, 0), _count_moves(nums, 1))
