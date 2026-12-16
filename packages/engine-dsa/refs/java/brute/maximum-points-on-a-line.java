import java.util.*;

class Solution {
    public int solve(int[][] points) {
        int n = points.length;
        int best = 1;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                long dx = (long) points[j][0] - points[i][0];
                long dy = (long) points[j][1] - points[i][1];
                int count = 0;
                for (int k = 0; k < n; k++) {
                    long cross = dx * ((long) points[k][1] - points[i][1]) - dy * ((long) points[k][0] - points[i][0]);
                    if (cross == 0) count++;
                }
                best = Math.max(best, count);
            }
        }
        return best;
    }
}
