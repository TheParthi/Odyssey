import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long best = Long.MIN_VALUE;
        for (int i = 0; i <= n; i++)
            for (int j = i; j <= n; j++) {
                long sum = 0;
                for (int k = 0; k < n; k++) sum += (k < i || k >= j) ? -nums[k] : nums[k];
                best = Math.max(best, sum);
            }
        return (int) best;
    }
}
