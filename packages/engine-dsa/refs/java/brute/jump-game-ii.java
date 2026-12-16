import java.util.*;

class Solution {
    private static final int INF = Integer.MAX_VALUE / 2;
    private int[] nums;

    private int fewest(int i) {
        if (i >= nums.length - 1) return 0;
        int best = INF;
        for (int step = 1; step <= nums[i]; step++) best = Math.min(best, 1 + fewest(i + step));
        return best;
    }

    public int solve(int[] nums) {
        this.nums = nums;
        return fewest(0);
    }
}
