import java.util.*;

class Solution {
    private static final int MOD = 1000000007;
    private int[] nums;

    private int ways(int i, int t) {
        if (i < 0) return t == 0 ? 1 : 0;
        return (int) (((long) ways(i - 1, t) + (nums[i] <= t ? ways(i - 1, t - nums[i]) : 0)) % MOD);
    }

    public int solve(int[] nums, int k) {
        this.nums = nums;
        return ways(nums.length - 1, k);
    }
}
