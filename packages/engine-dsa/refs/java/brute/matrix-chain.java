import java.util.*;

class Solution {
    private int[] nums;

    private long cost(int i, int j) {
        if (i == j) return 0;
        long best = Long.MAX_VALUE;
        for (int k = i; k < j; k++) best = Math.min(best, cost(i, k) + cost(k + 1, j) + (long) nums[i - 1] * nums[k] * nums[j]);
        return best;
    }

    public int solve(int[] nums) {
        this.nums = nums;
        return (int) cost(1, nums.length - 1);
    }
}
