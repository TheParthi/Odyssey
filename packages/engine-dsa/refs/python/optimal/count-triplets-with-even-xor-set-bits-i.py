from typing import List


def solve(a: List[int], b: List[int], c: List[int]) -> int:
    def parity(arr):
        cnt = [0, 0]
        for x in arr:
            cnt[bin(x).count('1') & 1] += 1
        return cnt

    pa, pb, pc = parity(a), parity(b), parity(c)
    even = pa[0] * pb[0] + pa[1] * pb[1]
    odd = pa[0] * pb[1] + pa[1] * pb[0]
    return even * pc[0] + odd * pc[1]
