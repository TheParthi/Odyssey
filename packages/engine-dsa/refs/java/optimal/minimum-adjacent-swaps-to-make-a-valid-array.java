import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int lo = 0, hi = 0, n = nums.length;
        for (int k = 1; k < n; k++) {
            if (nums[k] < nums[lo]) lo = k;
            if (nums[k] >= nums[hi]) hi = k;
        }
        if (lo == hi) return 0;
        if (lo > hi) return lo + (n - 1 - hi) - 1;
        return lo + (n - 1 - hi);
    }
}
