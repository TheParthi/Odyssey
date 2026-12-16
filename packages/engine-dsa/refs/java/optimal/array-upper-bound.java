import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1, ans = -1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (nums[mid] <= target) { if (nums[mid] == target) ans = mid; lo = mid + 1; }
            else hi = mid - 1;
        }
        return ans;
    }
}
