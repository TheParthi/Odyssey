import java.util.*;

class Solution {
    public boolean solve(int[][] points) {
        Set<Long> seen = new HashSet<>();
        long minX = points[0][0], maxX = points[0][0];
        for (int[] p : points) {
            seen.add(p[0] * 4000000007L + p[1]);
            minX = Math.min(minX, p[0]);
            maxX = Math.max(maxX, p[0]);
        }
        long s = minX + maxX;
        for (int[] p : points) if (!seen.contains((s - p[0]) * 4000000007L + p[1])) return false;
        return true;
    }
}
