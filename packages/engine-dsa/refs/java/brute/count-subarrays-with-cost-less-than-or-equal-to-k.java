import java.util.*;

class Solution {
    public int solve(int[] nums, long k) {
        int count = 0;
        for (int l = 0; l < nums.length; l++) {
            int hi = nums[l], lo = nums[l];
            for (int r = l; r < nums.length; r++) {
                hi = Math.max(hi, nums[r]);
                lo = Math.min(lo, nums[r]);
                if ((long) (hi - lo) * (r - l + 1) <= k) count++;
            }
        }
        return count;
    }
}
