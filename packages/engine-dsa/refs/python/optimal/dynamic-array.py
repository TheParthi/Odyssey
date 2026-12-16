from typing import List


def solve(nums: List[int]) -> str:
    def dynamic_array(size: int) -> List[int]:
        arr = [0] * size
        for k in range(size):
            arr[k] = nums[k]
        return arr

    ptr = dynamic_array(len(nums))
    return " ".join(str(x) for x in ptr)
