import java.util.*;

class Solution {
    private int[] nums;
    private int target;

    private int ways(int i, int sum) {
        if (i == nums.length) return sum == target ? 1 : 0;
        return ways(i + 1, sum + nums[i]) + ways(i + 1, sum - nums[i]);
    }

    public int solve(int[] nums, int target) {
        this.nums = nums;
        this.target = target;
        return ways(0, 0);
    }
}
