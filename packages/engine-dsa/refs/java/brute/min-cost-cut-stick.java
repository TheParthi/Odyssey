import java.util.*;

class Solution {
    private int[] c;

    private int f(int i, int j) {
        if (i > j) return 0;
        int best = Integer.MAX_VALUE;
        for (int p = i; p <= j; p++) best = Math.min(best, c[j + 1] - c[i - 1] + f(i, p - 1) + f(p + 1, j));
        return best;
    }

    public int solve(int n, int[] cuts) {
        int m = cuts.length;
        c = new int[m + 2];
        int[] sorted = cuts.clone();
        Arrays.sort(sorted);
        c[0] = 0;
        for (int i = 0; i < m; i++) c[i + 1] = sorted[i];
        c[m + 1] = n;
        return f(1, c.length - 2);
    }
}
