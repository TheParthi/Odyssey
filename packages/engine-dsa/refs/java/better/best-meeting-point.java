import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        List<Integer> rows = new ArrayList<>(), cols = new ArrayList<>();
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == 1) {
                    rows.add(r);
                    cols.add(c);
                }
            }
        }
        int bestRow = -1;
        for (int r = 0; r < grid.length; r++) {
            int cost = 0;
            for (int x : rows) cost += Math.abs(x - r);
            if (bestRow == -1 || cost < bestRow) bestRow = cost;
        }
        int bestCol = -1;
        for (int c = 0; c < grid[0].length; c++) {
            int cost = 0;
            for (int y : cols) cost += Math.abs(y - c);
            if (bestCol == -1 || cost < bestCol) bestCol = cost;
        }
        return bestRow + bestCol;
    }
}
