import java.util.*;

class Solution {
    public boolean solve(int[][] mat, int target) {
        int m = mat[0].length;
        for (int[] row : mat) {
            if (target < row[0] || target > row[m - 1]) continue;
            int lo = 0, hi = m - 1;
            while (lo <= hi) {
                int mid = (lo + hi) >>> 1;
                if (row[mid] == target) return true;
                if (row[mid] < target) lo = mid + 1;
                else hi = mid - 1;
            }
            return false;
        }
        return false;
    }
}
