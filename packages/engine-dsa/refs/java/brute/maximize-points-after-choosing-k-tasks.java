import java.util.*;

class Solution {
    private static final long NONE = Long.MIN_VALUE / 4;
    private int[] t1;
    private int[] t2;
    private int k;

    public int solve(int[] technique1, int[] technique2, int k) {
        this.t1 = technique1;
        this.t2 = technique2;
        this.k = k;
        return (int) best(0, 0);
    }

    private long best(int i, int ones) {
        if (i == t1.length) return ones >= k ? 0 : NONE;
        long a = best(i + 1, ones + 1);
        long b = best(i + 1, ones);
        if (a != NONE) a += t1[i];
        if (b != NONE) b += t2[i];
        return Math.max(a, b);
    }
}
