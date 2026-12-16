import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        long half = (long) grid.length * grid[0].length / 2;
        int lo = grid[0][0], hi = grid[0][grid[0].length - 1];
        for (int[] row : grid) { lo = Math.min(lo, row[0]); hi = Math.max(hi, row[row.length - 1]); }
        while (lo < hi) {
            int mid = (int) Math.floorDiv((long) lo + hi, 2L);
            long count = 0;
            for (int[] row : grid) {
                int a = 0, b = row.length;
                while (a < b) {
                    int m = (a + b) / 2;
                    if (row[m] <= mid) a = m + 1; else b = m;
                }
                count += a;
            }
            if (count <= half) lo = mid + 1; else hi = mid;
        }
        return lo;
    }
}
