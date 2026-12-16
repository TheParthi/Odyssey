import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int best = nums[0], cur = 0;
        for (int i = 0; i < n; i++) {
            cur = Math.max(cur + nums[i], nums[i]);
            best = Math.max(best, cur);
        }
        int[] rightBest = new int[n];
        int suffix = 0;
        for (int i = n - 1; i >= 0; i--) {
            suffix += nums[i];
            rightBest[i] = i == n - 1 ? suffix : Math.max(rightBest[i + 1], suffix);
        }
        int prefix = 0;
        for (int i = 0; i + 1 < n; i++) {
            prefix += nums[i];
            best = Math.max(best, prefix + rightBest[i + 1]);
        }
        return best;
    }
}
