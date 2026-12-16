from typing import List


def solve(plates: List[int]) -> int:
    stacks = []
    head = 0
    last = 0
    for i, x in enumerate(plates):
        if x < last:
            return i
        lo, hi = head, len(stacks)
        while lo < hi:
            mid = (lo + hi) >> 1
            if stacks[mid][0] < x:
                lo = mid + 1
            else:
                hi = mid
        if lo == len(stacks):
            stacks.append([x])
            continue
        if stacks[lo][-1] < x:
            while stacks[head][-1] < x:
                last = stacks[head].pop()
                if not stacks[head]:
                    head += 1
            lo = head
        stacks[lo].append(x)
    return len(plates)
