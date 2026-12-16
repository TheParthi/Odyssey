import java.util.*;

class Solution {
    private int[] nums;
    private long[][] memo;

    private long cost(int i, int j) {
        if (i == j) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        long best = Long.MAX_VALUE;
        for (int k = i; k < j; k++) best = Math.min(best, cost(i, k) + cost(k + 1, j) + (long) nums[i - 1] * nums[k] * nums[j]);
        return memo[i][j] = best;
    }

    public int solve(int[] nums) {
        this.nums = nums;
        int n = nums.length;
        memo = new long[n][n];
        for (long[] row : memo) Arrays.fill(row, -1);
        return (int) cost(1, n - 1);
    }
}
