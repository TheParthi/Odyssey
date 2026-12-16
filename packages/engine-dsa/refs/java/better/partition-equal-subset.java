import java.util.*;

class Solution {
    private int[] nums;
    private Boolean[][] memo;

    private boolean can(int i, int t) {
        if (i < 0 || t == 0) return t == 0;
        if (memo[i][t] != null) return memo[i][t];
        boolean r = can(i - 1, t) || (nums[i] <= t && can(i - 1, t - nums[i]));
        memo[i][t] = r;
        return r;
    }

    public boolean solve(int[] nums) {
        int total = 0;
        for (int x : nums) total += x;
        if (total % 2 == 1) return false;
        this.nums = nums;
        int goal = total / 2;
        memo = new Boolean[nums.length][goal + 1];
        return can(nums.length - 1, goal);
    }
}
