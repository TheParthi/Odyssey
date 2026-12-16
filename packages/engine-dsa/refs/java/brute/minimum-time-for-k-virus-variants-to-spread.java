import java.util.*;

class Solution {
    public int solve(int[][] points, int k) {
        int x0 = Integer.MAX_VALUE, x1 = Integer.MIN_VALUE, y0 = Integer.MAX_VALUE, y1 = Integer.MIN_VALUE;
        for (int[] p : points) {
            x0 = Math.min(x0, p[0]);
            x1 = Math.max(x1, p[0]);
            y0 = Math.min(y0, p[1]);
            y1 = Math.max(y1, p[1]);
        }
        for (int t = 0; ; t++) {
            for (int x = x0; x <= x1; x++) {
                for (int y = y0; y <= y1; y++) {
                    int c = 0;
                    for (int[] p : points) {
                        if (Math.abs(p[0] - x) + Math.abs(p[1] - y) <= t) c++;
                    }
                    if (c >= k) return t;
                }
            }
        }
    }
}
