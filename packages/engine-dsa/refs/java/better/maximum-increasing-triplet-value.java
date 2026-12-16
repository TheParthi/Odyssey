import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int best = 0;
        for (int j = 1; j < n - 1; j++) {
            int a = 0, c = 0;
            for (int i = 0; i < j; i++) {
                if (nums[i] < nums[j] && nums[i] > a) a = nums[i];
            }
            for (int k = j + 1; k < n; k++) {
                if (nums[k] > nums[j] && nums[k] > c) c = nums[k];
            }
            if (a > 0 && c > 0) best = Math.max(best, a - nums[j] + c);
        }
        return best;
    }
}
