from typing import List


def solve(a: List[str], b: List[str]) -> bool:
    lists = [a, b]
    pos = [1, 0]
    turn = 1
    last = a[0]
    while pos[turn] < len(lists[turn]):
        w = lists[turn][pos[turn]]
        pos[turn] += 1
        if w > last and (w[0] == last[0] or ord(w[0]) == ord(last[0]) + 1):
            last = w
            turn = 1 - turn
    return turn == 1
