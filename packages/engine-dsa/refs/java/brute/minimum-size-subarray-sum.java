import java.util.*;

class Solution {
    public int solve(int target, int[] nums) {
        int n = nums.length;
        int best = Integer.MAX_VALUE;
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                long sum = 0;
                for (int k = i; k <= j; k++) sum += nums[k];
                if (sum >= target) best = Math.min(best, j - i + 1);
            }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }
}
