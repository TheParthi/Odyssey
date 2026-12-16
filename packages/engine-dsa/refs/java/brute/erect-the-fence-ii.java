class Solution {
    private static boolean covers(double[] c, int[][] trees) {
        for (int[] p : trees) {
            if (Math.hypot(p[0] - c[0], p[1] - c[1]) > c[2] + 1e-9) return false;
        }
        return true;
    }

    public double[] solve(int[][] trees) {
        int n = trees.length;
        double[] best = null;
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                int[] a = trees[i], b = trees[j];
                double[] cand = { (a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0,
                        Math.hypot(a[0] - b[0], a[1] - b[1]) / 2.0 };
                if (covers(cand, trees) && (best == null || cand[2] < best[2])) best = cand;
                for (int k = j + 1; k < n; k++) {
                    int[] p = trees[k];
                    long d = 2L * (a[0] * (b[1] - p[1]) + b[0] * (p[1] - a[1]) + p[0] * (a[1] - b[1]));
                    if (d == 0) continue;
                    long sa = (long) a[0] * a[0] + (long) a[1] * a[1];
                    long sb = (long) b[0] * b[0] + (long) b[1] * b[1];
                    long sp = (long) p[0] * p[0] + (long) p[1] * p[1];
                    double ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / (double) d;
                    double uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / (double) d;
                    double[] tri = { ux, uy, Math.hypot(a[0] - ux, a[1] - uy) };
                    if (covers(tri, trees) && (best == null || tri[2] < best[2])) best = tri;
                }
            }
        }
        return best;
    }
}
