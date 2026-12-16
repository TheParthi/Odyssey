import java.util.*;

class Solution {
    public int[] solve(Query[] queries) {
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            String type = queries[i].op;
            long budget = queries[i].a1;
            long lo = 0, hi = Math.min(1000000000L, budget + 1), best = -1;
            while (lo <= hi) {
                long mid = (lo + hi) / 2;
                if (fits(type, mid, budget)) { best = mid; lo = mid + 1; } else hi = mid - 1;
            }
            out[i] = (int) best;
        }
        return out;
    }

    static boolean fits(String type, long n, long budget) {
        if (type.equals("LINEAR")) return n <= budget;
        if (type.equals("QUADRATIC")) return (double) n * n <= budget;
        if (type.equals("CUBIC")) return (double) n * n * n <= budget;
        if (type.equals("EXPONENTIAL")) return n < 63 && (1L << n) <= budget;
        if (type.equals("NLOGN")) return (double) n * ceilLog2(n) <= budget;
        long f = 1;
        for (long k = 2; k <= n; k++) {
            f = f * k;
            if (f > budget) return false;
        }
        return f <= budget;
    }

    static long ceilLog2(long n) {
        long bits = 0;
        while ((1L << bits) < n) bits++;
        return bits;
    }
}
