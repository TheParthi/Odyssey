import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        List<List<Set<Integer>>> can = new ArrayList<>();
        for (int r = 0; r < m; r++) {
            List<Set<Integer>> row = new ArrayList<>();
            can.add(row);
            for (int c = 0; c < n; c++) {
                Set<Integer> here = new HashSet<>();
                if (r == 0 && c == 0) here.add(grid[0][0]);
                if (r > 0) for (int v : can.get(r - 1).get(c)) here.add(v ^ grid[r][c]);
                if (c > 0) for (int v : row.get(c - 1)) here.add(v ^ grid[r][c]);
                row.add(here);
            }
        }
        return Collections.min(can.get(m - 1).get(n - 1));
    }
}
