import java.util.*;

class Solution {
    private int[] nums;

    private boolean can(int i, int t) {
        if (i < 0 || t == 0) return t == 0;
        return can(i - 1, t) || (nums[i] <= t && can(i - 1, t - nums[i]));
    }

    public boolean solve(int[] nums, int target) {
        this.nums = nums;
        return can(nums.length - 1, target);
    }
}
