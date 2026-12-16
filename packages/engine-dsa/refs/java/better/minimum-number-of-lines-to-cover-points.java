import java.util.*;

class Solution {
    int n, full; int[][] p; int[] memo;
    boolean col(int i, int j, int k) {
        return (long)(p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) == (long)(p[j][1] - p[i][1]) * (p[k][0] - p[i][0]);
    }
    int cover(int mask) {
        if (mask == full) return 0;
        if (memo[mask] != -1) return memo[mask];
        int i = 0;
        while ((mask & (1 << i)) != 0) i++;
        int best = 1;
        if ((mask | (1 << i)) != full) {
            best = n;
            for (int j = i + 1; j < n; j++) {
                if ((mask & (1 << j)) == 0) {
                    int next = mask;
                    for (int k = 0; k < n; k++) if (col(i, j, k)) next |= 1 << k;
                    best = Math.min(best, 1 + cover(next));
                }
            }
        }
        return memo[mask] = best;
    }
    public int solve(int[][] points) {
        p = points; n = points.length; full = (1 << n) - 1;
        memo = new int[full + 1]; Arrays.fill(memo, -1);
        return cover(0);
    }
}
