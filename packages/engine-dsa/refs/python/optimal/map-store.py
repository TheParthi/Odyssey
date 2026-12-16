from typing import List


def solve(roll: List[int], marks: List[int]) -> List[List[int]]:
    store = {}
    for i in range(len(roll)):
        store[roll[i]] = marks[i]
    return [[k, store[k]] for k in sorted(store)]
