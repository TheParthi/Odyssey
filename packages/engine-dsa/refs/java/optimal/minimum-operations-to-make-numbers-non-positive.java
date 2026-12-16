import java.util.*;

class Solution {
    public int solve(int[] nums, int x, int y) {
        long mx = 0;
        for (int v : nums) mx = Math.max(mx, v);
        long lo = 1, hi = Math.max(1, (mx + y - 1) / y);
        while (lo < hi) {
            long mid = (lo + hi) / 2, need = 0;
            for (int v : nums)
                if (v > mid * y) need += (v - mid * y + (x - y) - 1) / (x - y);
            if (need <= mid) hi = mid; else lo = mid + 1;
        }
        return (int) lo;
    }
}
