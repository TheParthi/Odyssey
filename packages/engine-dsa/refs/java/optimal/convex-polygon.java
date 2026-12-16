class Solution {
    public boolean solve(int[][] points) {
        int n = points.length;
        int sign = 0;
        for (int i = 0; i < n; i++) {
            int[] a = points[i], b = points[(i + 1) % n], c = points[(i + 2) % n];
            long cross = (long) (b[0] - a[0]) * (c[1] - b[1]) - (long) (b[1] - a[1]) * (c[0] - b[0]);
            if (cross == 0) continue;
            int sg = cross > 0 ? 1 : -1;
            if (sign != 0 && sg != sign) return false;
            sign = sg;
        }
        return true;
    }
}
