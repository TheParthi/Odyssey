import java.util.*;

class Solution {
    private static int ceilLog2(long n) {
        int bits = 0;
        while ((1L << bits) < n) bits++;
        return bits;
    }

    // Returns the cost of size n, or Long.MAX_VALUE once it overflows.
    private static long cost(String t, long n) {
        switch (t) {
            case "LINEAR": return n;
            case "QUADRATIC": return n > 3037000499L ? Long.MAX_VALUE : n * n;
            case "CUBIC": return n > 2097151L ? Long.MAX_VALUE : n * n * n;
            case "NLOGN": return n <= 1 ? 0 : n * ceilLog2(n);
            case "EXPONENTIAL": return n >= 62 ? Long.MAX_VALUE : 1L << n;
            default:
                long f = 1;
                for (long k = 2; k <= n; k++) {
                    if (f > Long.MAX_VALUE / k) return Long.MAX_VALUE;
                    f *= k;
                }
                return f;
        }
    }

    public int[] solve(Query[] queries) {
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            String t = queries[i].op;
            long budget = queries[i].a1;
            long n = 0;
            long best = -1;
            long c = cost(t, n);
            while (c <= budget && n <= 1000000000L) {
                best = n;
                n++;
                c = cost(t, n);
            }
            out[i] = (int) best;
        }
        return out;
    }
}
