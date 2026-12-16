from typing import List


def solve(nums: List[int], a: int, b: int, c: int) -> List[int]:
    def f(x: int) -> int:
        return a * x * x + b * x + c

    n = len(nums)
    out = [0] * n
    i, j = 0, n - 1
    k = n - 1 if a >= 0 else 0
    while i <= j:
        fi, fj = f(nums[i]), f(nums[j])
        if a >= 0:
            if fi >= fj:
                out[k] = fi
                i += 1
            else:
                out[k] = fj
                j -= 1
            k -= 1
        else:
            if fi <= fj:
                out[k] = fi
                i += 1
            else:
                out[k] = fj
                j -= 1
            k += 1
    return out
