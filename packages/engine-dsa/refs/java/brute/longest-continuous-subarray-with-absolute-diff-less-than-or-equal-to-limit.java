import java.util.*;

class Solution {
    public int solve(int[] nums, int limit) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            int low = nums[i], high = nums[i];
            for (int j = i; j < nums.length; j++) {
                low = Math.min(low, nums[j]);
                high = Math.max(high, nums[j]);
                if (high - low > limit) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
