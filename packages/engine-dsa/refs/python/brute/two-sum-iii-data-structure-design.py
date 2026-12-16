from typing import Any, List, Optional


class TwoSum:
    def __init__(self):
        self.nums = []

    def add(self, number):
        self.nums.append(number)

    def find(self, value):
        nums = self.nums
        for i in range(len(nums)):
            for j in range(i + 1, len(nums)):
                if nums[i] + nums[j] == value:
                    return True
        return False


def solve(ops: List[Op]) -> List[bool]:
    sums = TwoSum()
    out = []
    for o in ops:
        if o.op == 'add':
            sums.add(o.a1)
        else:
            out.append(sums.find(o.a1))
    return out
