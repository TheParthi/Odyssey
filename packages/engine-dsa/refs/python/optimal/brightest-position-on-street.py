from typing import List


def solve(lights: List[List[int]]) -> int:
    diff = {}
    for pos, rng in lights:
        left, right = pos - rng, pos + rng + 1
        diff[left] = diff.get(left, 0) + 1
        diff[right] = diff.get(right, 0) - 1
    bright = 0
    best = -1
    answer = 0
    for p in sorted(diff):
        bright += diff[p]
        if bright > best:
            best = bright
            answer = p
    return answer
