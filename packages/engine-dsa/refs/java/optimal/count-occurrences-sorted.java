import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        return firstAtLeast(nums, (long) target + 1) - firstAtLeast(nums, target);
    }

    private int firstAtLeast(int[] nums, long x) {
        int lo = 0, hi = nums.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }
}
