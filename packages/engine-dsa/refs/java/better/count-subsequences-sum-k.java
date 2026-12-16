import java.util.*;

class Solution {
    private int count(int[] nums, int k, int i, long sum) {
        if (sum > k) return 0;
        if (i == nums.length) return sum == k ? 1 : 0;
        return count(nums, k, i + 1, sum + nums[i]) + count(nums, k, i + 1, sum);
    }

    public int solve(int[] nums, int k) {
        return count(nums, k, 0, 0);
    }
}
