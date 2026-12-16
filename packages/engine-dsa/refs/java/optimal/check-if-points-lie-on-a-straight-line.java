import java.util.*;

class Solution {
    public boolean solve(int[][] points) {
        long x0 = points[0][0], y0 = points[0][1];
        long dx = points[1][0] - x0, dy = points[1][1] - y0;
        for (int k = 2; k < points.length; k++) {
            if (dx * (points[k][1] - y0) - dy * (points[k][0] - x0) != 0) return false;
        }
        return true;
    }
}
