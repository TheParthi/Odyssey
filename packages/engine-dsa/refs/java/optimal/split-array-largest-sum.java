import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        long lo = 0, hi = 0;
        for (int x : nums) { lo = Math.max(lo, x); hi += x; }
        while (lo < hi) {
            long cap = (lo + hi) / 2;
            int parts = 1;
            long sum = 0;
            for (int x : nums) {
                if (sum + x > cap) { parts++; sum = x; }
                else sum += x;
            }
            if (parts <= k) hi = cap;
            else lo = cap + 1;
        }
        return (int) lo;
    }
}
