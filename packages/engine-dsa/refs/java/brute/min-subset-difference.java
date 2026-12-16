import java.util.*;

class Solution {
    private int[] nums;
    private int total;

    private int best(int i, int a) {
        if (i < 0) return Math.abs(total - 2 * a);
        return Math.min(best(i - 1, a + nums[i]), best(i - 1, a));
    }

    public int solve(int[] nums) {
        this.nums = nums;
        total = 0;
        for (int x : nums) total += x;
        return best(nums.length - 1, 0);
    }
}
