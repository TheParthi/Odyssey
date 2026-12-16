import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int last = nums[nums.length - 1];
        int lo = 0, hi = nums.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] > last) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }
}
