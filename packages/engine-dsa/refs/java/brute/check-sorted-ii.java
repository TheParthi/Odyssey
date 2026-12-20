import java.util.*;

class Solution {
    private boolean go(int[] nums, int i) {
        if (i >= nums.length - 1) return true;
        if (nums[i] > nums[i + 1]) return false;
        return go(nums, i + 1);
    }

    public boolean solve(int[] nums) {
        return go(nums, 0);
    }
}
