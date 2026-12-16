import java.util.*;

class Solution {
    public boolean solve(int[][] points) {
        long minX = points[0][0];
        long maxX = points[0][0];
        for (int[] p : points) {
            minX = Math.min(minX, p[0]);
            maxX = Math.max(maxX, p[0]);
        }
        long s = minX + maxX;
        for (int[] p : points) {
            boolean found = false;
            for (int[] q : points) {
                if (q[0] == s - p[0] && q[1] == p[1]) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                return false;
            }
        }
        return true;
    }
}
