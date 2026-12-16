from typing import List


def solve(boxes: List[int], warehouse: List[int]) -> int:
    room = 0
    for x in sorted(boxes, reverse=True):
        if room >= len(warehouse):
            break
        if x <= warehouse[room]:
            room += 1
    return room
