import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        int bestRow = -1, bestCount = 0;
        for (int i = 0; i < mat.length; i++) {
            int m = mat[i].length, lo = 0, hi = m;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (mat[i][mid] == 1) hi = mid;
                else lo = mid + 1;
            }
            if (m - lo > bestCount) {
                bestCount = m - lo;
                bestRow = i;
            }
        }
        return bestRow;
    }
}
