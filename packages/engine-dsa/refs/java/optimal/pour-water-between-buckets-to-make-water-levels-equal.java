import java.util.*;

class Solution {
    public double solve(int[] buckets, int loss) {
        int keep = 100 - loss;
        double lo = Integer.MAX_VALUE, hi = Integer.MIN_VALUE;
        for (int b : buckets) { lo = Math.min(lo, b); hi = Math.max(hi, b); }
        for (int round = 0; round < 27; round++) {
            double mid = (lo + hi) / 2;
            double gap = 0;
            for (int b : buckets) gap += b > mid ? (b - mid) * keep : (b - mid) * 100;
            if (gap >= 0) lo = mid; else hi = mid;
        }
        return lo;
    }
}
