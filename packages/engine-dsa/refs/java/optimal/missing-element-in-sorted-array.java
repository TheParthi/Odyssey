import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int lo = 0, hi = nums.length - 1;
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            long missing = (long) nums[mid] - nums[0] - mid;
            if (missing < k) lo = mid; else hi = mid - 1;
        }
        return (int) ((long) nums[lo] + k - ((long) nums[lo] - nums[0] - lo));
    }
}
