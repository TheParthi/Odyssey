import java.util.*;

class Solution {
    public int solve(int[][] matrix) {
        int n = matrix.length, m = matrix[0].length;
        int half = (n * m) / 2;
        int lo = matrix[0][0], hi = matrix[0][m - 1];
        for (int r = 1; r < n; r++) {
            lo = Math.min(lo, matrix[r][0]);
            hi = Math.max(hi, matrix[r][m - 1]);
        }
        while (lo <= hi) {
            int mid = (int) Math.floorDiv((long) lo + hi, 2L);
            int count = 0;
            for (int r = 0; r < n; r++) {
                int a = 0, b = m;
                while (a < b) {
                    int k = (a + b) / 2;
                    if (matrix[r][k] <= mid) a = k + 1;
                    else b = k;
                }
                count += a;
            }
            if (count <= half) lo = mid + 1;
            else hi = mid - 1;
        }
        return lo;
    }
}
