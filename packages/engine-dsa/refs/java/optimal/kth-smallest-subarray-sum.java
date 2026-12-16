import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        long lo = Long.MAX_VALUE, hi = 0;
        for (int x : nums) { lo = Math.min(lo, x); hi += x; }
        while (lo < hi) {
            long mid = Math.floorDiv(lo + hi, 2L);
            long count = 0, run = 0;
            int left = 0;
            for (int right = 0; right < nums.length; right++) {
                run += nums[right];
                while (run > mid) { run -= nums[left]; left++; }
                count += right - left + 1;
            }
            if (count >= k) hi = mid; else lo = mid + 1;
        }
        return (int) lo;
    }
}
