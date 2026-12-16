from typing import List


def solve(nums: List[int]) -> List[int]:
    perms = []
    used = [False] * len(nums)
    cur = []

    def build():
        if len(cur) == len(nums):
            perms.append("".join(cur))
            return
        for k in range(len(nums)):
            if not used[k]:
                used[k] = True
                cur.append(str(nums[k]))
                build()
                cur.pop()
                used[k] = False

    build()
    perms.sort()
    me = "".join(str(x) for x in nums)
    nxt = next((p for p in perms if p > me), perms[0])
    return [int(c) for c in nxt]
