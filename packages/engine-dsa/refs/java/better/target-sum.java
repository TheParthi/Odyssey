import java.util.*;

class Solution {
    private int[] nums;
    private int[][] memo;

    private int ways(int i, int rem) {
        if (i == nums.length) return rem == 0 ? 1 : 0;
        if (memo[i][rem] != -1) return memo[i][rem];
        int count = ways(i + 1, rem);
        if (nums[i] <= rem) count += ways(i + 1, rem - nums[i]);
        return memo[i][rem] = count;
    }

    public int solve(int[] nums, int target) {
        int total = 0;
        for (int x : nums) total += x;
        int t = Math.abs(target);
        if (total < t || (total - t) % 2 != 0) return 0;
        int need = (total - t) / 2;
        this.nums = nums;
        memo = new int[nums.length][need + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return ways(0, need);
    }
}
