import java.util.*;

class Solution {
    private boolean go(int[] nums, int k, int i, long sum) {
        if (sum == k) return true;
        if (i == nums.length || sum > k) return false;
        return go(nums, k, i + 1, sum + nums[i]) || go(nums, k, i + 1, sum);
    }

    public boolean solve(int[] nums, int k) {
        return go(nums, k, 0, 0);
    }
}
