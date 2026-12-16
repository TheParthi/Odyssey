import java.util.*;

class Solution {
    private int[] nums;

    public int solve(int[] nums) {
        this.nums = nums;
        return (int) hop(0);
    }

    private long hop(int i) {
        if (i == nums.length - 1) return 0;
        long best = 0;
        for (int j = i + 1; j < nums.length; j++) best = Math.max(best, (long) (j - i) * nums[j] + hop(j));
        return best;
    }
}
