from typing import List


def solve(nums: List[int]) -> int:
    def query(a, b, c, d):
        if not (0 <= a < b < c < d < len(nums)):
            raise ValueError("query needs 0 <= a < b < c < d < n")
        ones = nums[a] + nums[b] + nums[c] + nums[d]
        return 0 if ones == 2 else (4 if ones in (0, 4) else 2)

    n = len(nums)
    same = [1] * n
    for i in range(n):
        for j in range(i + 1, n):
            others = [x for x in range(5) if x != i and x != j][:3]
            with_i = query(*sorted(others + [i]))
            with_j = query(*sorted(others + [j]))
            if with_i == with_j:
                same[i] += 1
                same[j] += 1
    for i in range(n):
        if same[i] * 2 > n:
            return i
    return -1
