import java.util.*;

class Solution {
    public int solve(int n, int[][] restrictions, int[] diff) {
        int top = 0;
        for (int d : diff) top += d;
        int[] lim = new int[n];
        Arrays.fill(lim, top);
        lim[0] = 0;
        for (int[] r : restrictions) lim[r[0]] = Math.min(lim[r[0]], r[1]);
        for (int i = 1; i < n; i++) lim[i] = Math.min(lim[i], lim[i - 1] + diff[i - 1]);
        for (int i = n - 2; i >= 0; i--) lim[i] = Math.min(lim[i], lim[i + 1] + diff[i]);
        int best = Integer.MIN_VALUE;
        for (int v : lim) best = Math.max(best, v);
        return best;
    }
}
