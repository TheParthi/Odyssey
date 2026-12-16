from typing import List


def solve(nums: List[int]) -> int:
    def query(a, b, c, d):
        ones = nums[a] + nums[b] + nums[c] + nums[d]
        return 0 if ones == 2 else (4 if ones in (0, 4) else 2)

    n = len(nums)
    base = query(0, 1, 2, 3)
    same, other, first_same, first_other = 1, 0, 3, n
    for i in range(4, n):
        if query(0, 1, 2, i) == base:
            same += 1
        else:
            other += 1
            first_other = min(first_other, i)
    ref = query(0, 1, 2, 4)
    for i in range(3):
        r = [x for x in range(5) if x != i]
        if query(*r) == ref:
            same += 1
            first_same = min(first_same, i)
        else:
            other += 1
            first_other = min(first_other, i)
    if same == other:
        return -1
    return first_same if same > other else first_other
