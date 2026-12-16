import java.util.*;

class Solution {
    private int[] nums;
    private int total;
    private int[][] memo;

    private int best(int i, int a) {
        if (i < 0) return Math.abs(total - 2 * a);
        if (memo[i][a] != -1) return memo[i][a];
        return memo[i][a] = Math.min(best(i - 1, a + nums[i]), best(i - 1, a));
    }

    public int solve(int[] nums) {
        this.nums = nums;
        total = 0;
        for (int x : nums) total += x;
        memo = new int[nums.length][total + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return best(nums.length - 1, 0);
    }
}
