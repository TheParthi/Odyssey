import java.util.*;

class Solution {
    private static final int MOD = 1000000007;
    private int[] nums;
    private int[][] memo;

    private int ways(int i, int t) {
        if (i < 0) return t == 0 ? 1 : 0;
        if (memo[i][t] != -1) return memo[i][t];
        return memo[i][t] = (int) (((long) ways(i - 1, t) + (nums[i] <= t ? ways(i - 1, t - nums[i]) : 0)) % MOD);
    }

    public int solve(int[] nums, int d) {
        int total = 0;
        for (int x : nums) total += x;
        if (total < d || (total - d) % 2 == 1) return 0;
        this.nums = nums;
        int goal = (total - d) / 2;
        memo = new int[nums.length][goal + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return ways(nums.length - 1, goal);
    }
}
