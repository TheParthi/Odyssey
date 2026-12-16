class Solution {
    int n, full; int[][] p;
    boolean col(int i, int j, int k) {
        return (long)(p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) == (long)(p[j][1] - p[i][1]) * (p[k][0] - p[i][0]);
    }
    int cover(int mask) {
        if (mask == full) return 0;
        int i = 0;
        while ((mask & (1 << i)) != 0) i++;
        if ((mask | (1 << i)) == full) return 1;
        int best = n;
        for (int j = i + 1; j < n; j++) {
            if ((mask & (1 << j)) == 0) {
                int next = mask;
                for (int k = 0; k < n; k++) if (col(i, j, k)) next |= 1 << k;
                best = Math.min(best, 1 + cover(next));
            }
        }
        return best;
    }
    public int solve(int[][] points) {
        p = points; n = points.length; full = (1 << n) - 1;
        return cover(0);
    }
}
