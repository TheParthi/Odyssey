import java.util.*;

class Solution {
    public double solve(int[] nums, int k) {
        double lo = Double.MAX_VALUE, hi = -Double.MAX_VALUE;
        for (int x : nums) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
        for (int it = 0; it < 20; it++) {
            double mid = (lo + hi) / 2;
            double cur = 0, prev = 0, minPrev = 0;
            boolean ok = false;
            for (int i = 0; i < k; i++) cur += nums[i] - mid;
            if (cur >= 0) ok = true;
            for (int i = k; i < nums.length; i++) {
                cur += nums[i] - mid;
                prev += nums[i - k] - mid;
                minPrev = Math.min(minPrev, prev);
                if (cur - minPrev >= 0) ok = true;
            }
            if (ok) lo = mid; else hi = mid;
        }
        return lo;
    }
}
