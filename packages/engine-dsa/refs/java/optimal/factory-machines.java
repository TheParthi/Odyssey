import java.util.*;

class Solution {
    public int solve(int[] nums, int t) {
        long mn = Long.MAX_VALUE;
        for (int k : nums) mn = Math.min(mn, k);
        long lo = 1, hi = mn * t;
        while (lo < hi) {
            long mid = (lo + hi) / 2;
            long made = 0;
            for (int k : nums) made += mid / k;
            if (made >= t) hi = mid; else lo = mid + 1;
        }
        return (int) lo;
    }
}
