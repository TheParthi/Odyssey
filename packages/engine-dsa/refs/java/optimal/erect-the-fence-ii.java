class Solution {
    private static boolean inside(double[] c, int[] q) {
        return Math.hypot(q[0] - c[0], q[1] - c[1]) <= c[2] + 1e-9;
    }

    private static double[] through3(int[] a, int[] b, int[] p) {
        double d = 2.0 * (a[0] * (double) (b[1] - p[1]) + b[0] * (double) (p[1] - a[1]) + p[0] * (double) (a[1] - b[1]));
        double sa = (double) a[0] * a[0] + (double) a[1] * a[1];
        double sb = (double) b[0] * b[0] + (double) b[1] * b[1];
        double sp = (double) p[0] * p[0] + (double) p[1] * p[1];
        double ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / d;
        double uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / d;
        return new double[] { ux, uy, Math.hypot(a[0] - ux, a[1] - uy) };
    }

    public double[] solve(int[][] trees) {
        double[] c = { trees[0][0], trees[0][1], 0 };
        for (int i = 1; i < trees.length; i++) {
            if (inside(c, trees[i])) continue;
            c = new double[] { trees[i][0], trees[i][1], 0 };
            for (int j = 0; j < i; j++) {
                if (inside(c, trees[j])) continue;
                c = new double[] { (trees[i][0] + trees[j][0]) / 2.0, (trees[i][1] + trees[j][1]) / 2.0,
                        Math.hypot(trees[i][0] - trees[j][0], trees[i][1] - trees[j][1]) / 2.0 };
                for (int k = 0; k < j; k++) if (!inside(c, trees[k])) c = through3(trees[i], trees[j], trees[k]);
            }
        }
        return c;
    }
}
