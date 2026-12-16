import java.util.*;

class Solution {
    private boolean contains(int[] nums, long v) {
        for (int x : nums) if (x == v) return true;
        return false;
    }

    public int solve(int[] nums) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            long x = nums[i];
            int len = 1;
            while (contains(nums, x + 1)) { x++; len++; }
            best = Math.max(best, len);
        }
        return best;
    }
}
