import java.util.*;

class Solution {
    private int[] nums;

    private long best(int i) {
        if (i < 0) return 0;
        if (i == 0) return nums[0];
        return Math.max(nums[i] + best(i - 2), best(i - 1));
    }

    public int solve(int[] nums) {
        this.nums = nums;
        return (int) best(nums.length - 1);
    }
}
