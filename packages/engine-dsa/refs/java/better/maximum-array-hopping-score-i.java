import java.util.*;

class Solution {
    private int[] nums;
    private long[] memo;

    public int solve(int[] nums) {
        this.nums = nums;
        memo = new long[nums.length];
        Arrays.fill(memo, -1);
        return (int) hop(0);
    }

    private long hop(int i) {
        if (i == nums.length - 1) return 0;
        if (memo[i] != -1) return memo[i];
        long best = 0;
        for (int j = i + 1; j < nums.length; j++) best = Math.max(best, (long) (j - i) * nums[j] + hop(j));
        memo[i] = best;
        return best;
    }
}
