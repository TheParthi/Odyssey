import java.util.*;

class Solution {
    private int[] parent;
    private int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length, total = rows * cols, last = total - 1;
        parent = new int[total];
        Integer[] order = new Integer[total];
        for (int k = 0; k < total; k++) { parent[k] = k; order[k] = k; }
        Arrays.sort(order, (p, q) -> Integer.compare(grid[q / cols][q % cols], grid[p / cols][p % cols]));
        boolean[] open = new boolean[total];
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        for (int id : order) {
            int r = id / cols, c = id % cols;
            open[id] = true;
            for (int[] d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && open[nr * cols + nc]) parent[find(id)] = find(nr * cols + nc);
            }
            if (find(0) == find(last)) return grid[r][c];
        }
        return -1;
    }
}
