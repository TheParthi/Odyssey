import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length, best = -1;
        for (int r = 0; r < n; r++)
            for (int c = 0; c < n; c++)
                if (grid[r][c] == 0) {
                    int near = Integer.MAX_VALUE;
                    for (int br = 0; br < n; br++)
                        for (int bc = 0; bc < n; bc++)
                            if (grid[br][bc] == 1) near = Math.min(near, Math.abs(r - br) + Math.abs(c - bc));
                    if (near != Integer.MAX_VALUE) best = Math.max(best, near);
                }
        return best;
    }
}
