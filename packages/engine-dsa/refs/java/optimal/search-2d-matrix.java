import java.util.*;

class Solution {
    public boolean solve(int[][] mat, int target) {
        int n = mat.length, m = mat[0].length;
        int lo = 0, hi = n * m - 1;
        while (lo <= hi) {
            int mid = (lo + hi) >>> 1;
            int value = mat[mid / m][mid % m];
            if (value == target) return true;
            if (value < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return false;
    }
}
