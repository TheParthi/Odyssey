import java.util.*;

class Solution {
    public int solve(int[][] points) {
        int n = points.length, count = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                for (int k = 0; k < n; k++) {
                    if (i != j && i != k && j != k) {
                        long dx = points[j][0] - points[i][0], dy = points[j][1] - points[i][1];
                        long ex = points[k][0] - points[i][0], ey = points[k][1] - points[i][1];
                        if (dx * dx + dy * dy == ex * ex + ey * ey) count++;
                    }
                }
            }
        }
        return count;
    }
}
