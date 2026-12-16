class Solution {
    public boolean solve(int[][] points) {
        int n = points.length;
        for (int i = 0; i < n; i++) {
            int ax = points[i][0], ay = points[i][1];
            int bx = points[(i + 1) % n][0], by = points[(i + 1) % n][1];
            boolean pos = false, neg = false;
            for (int j = 0; j < n; j++) {
                long side = (long) (bx - ax) * (points[j][1] - ay) - (long) (by - ay) * (points[j][0] - ax);
                if (side > 0) pos = true;
                if (side < 0) neg = true;
            }
            if (pos && neg) return false;
        }
        return true;
    }
}
