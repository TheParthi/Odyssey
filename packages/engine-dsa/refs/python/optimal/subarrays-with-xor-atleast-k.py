from typing import List


def solve(nums: List[int], k: int) -> int:
    B = 4
    kids = [-1, -1]
    cnt = [0]
    total = 0
    p = 0
    for i in range(len(nums) + 1):
        p = 0 if i == 0 else p ^ nums[i - 1]
        node = 0
        b = B - 1
        while b >= 0 and node != -1:
            bit = (p >> b) & 1
            if ((k >> b) & 1) == 0:
                if kids[2 * node + 1 - bit] != -1:
                    total += cnt[kids[2 * node + 1 - bit]]
                node = kids[2 * node + bit]
            else:
                node = kids[2 * node + 1 - bit]
            b -= 1
        if node != -1:
            total += cnt[node]
        node = 0
        for b in range(B - 1, -1, -1):
            bit = (p >> b) & 1
            if kids[2 * node + bit] == -1:
                kids[2 * node + bit] = len(cnt)
                kids.extend([-1, -1])
                cnt.append(0)
            node = kids[2 * node + bit]
            cnt[node] += 1
    return total
