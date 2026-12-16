from typing import List


def solve(nums: List[int]) -> List[int]:
    def is_palindrome(x: int) -> bool:
        bits = bin(x)[2:]
        return bits == bits[::-1]

    ans = []
    for x in nums:
        d = 0
        found = False
        while not found:
            if x - d >= 1 and is_palindrome(x - d):
                found = True
            elif is_palindrome(x + d):
                found = True
            else:
                d += 1
        ans.append(d)
    return ans
