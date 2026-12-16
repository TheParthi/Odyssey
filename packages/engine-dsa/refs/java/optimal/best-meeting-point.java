import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        List<Integer> rows = new ArrayList<>(), cols = new ArrayList<>();
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++) if (grid[r][c] == 1) rows.add(r);
        for (int c = 0; c < grid[0].length; c++)
            for (int r = 0; r < grid.length; r++) if (grid[r][c] == 1) cols.add(c);
        int midRow = rows.get(rows.size() >> 1), midCol = cols.get(cols.size() >> 1);
        int total = 0;
        for (int k = 0; k < rows.size(); k++) total += Math.abs(rows.get(k) - midRow) + Math.abs(cols.get(k) - midCol);
        return total;
    }
}
