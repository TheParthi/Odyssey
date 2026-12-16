import java.util.*;

class Solution {
    private int[] nums;
    private long[] memo;

    private long best(int i) {
        if (i < 0) return 0;
        if (i == 0) return nums[0];
        if (memo[i] != -1) return memo[i];
        memo[i] = Math.max(nums[i] + best(i - 2), best(i - 1));
        return memo[i];
    }

    public int solve(int[] nums) {
        this.nums = nums;
        memo = new long[nums.length];
        Arrays.fill(memo, -1);
        return (int) best(nums.length - 1);
    }
}
