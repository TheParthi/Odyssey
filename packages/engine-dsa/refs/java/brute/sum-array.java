import java.util.*;

class Solution {
    private int sumFrom(int[] nums, int i) {
        return i == nums.length ? 0 : nums[i] + sumFrom(nums, i + 1);
    }

    public int solve(int[] nums) {
        return sumFrom(nums, 0);
    }
}
