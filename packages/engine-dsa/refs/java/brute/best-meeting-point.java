import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        List<int[]> homes = new ArrayList<>();
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == 1) homes.add(new int[] { r, c });
            }
        }
        int best = -1;
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                int total = 0;
                for (int[] h : homes) total += Math.abs(h[0] - r) + Math.abs(h[1] - c);
                if (best == -1 || total < best) best = total;
            }
        }
        return best;
    }
}
