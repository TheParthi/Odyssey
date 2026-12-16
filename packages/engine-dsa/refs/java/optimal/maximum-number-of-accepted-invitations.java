import java.util.*;

class Solution {
    int[][] g;
    int[] match;
    boolean[] visited;
    int n;

    boolean tryBoy(int i) {
        for (int j = 0; j < n; j++) {
            if (g[i][j] == 1 && !visited[j]) {
                visited[j] = true;
                if (match[j] == -1 || tryBoy(match[j])) {
                    match[j] = i;
                    return true;
                }
            }
        }
        return false;
    }

    public int solve(int[][] grid) {
        g = grid;
        int m = grid.length;
        n = grid[0].length;
        match = new int[n];
        Arrays.fill(match, -1);
        int count = 0;
        for (int i = 0; i < m; i++) {
            visited = new boolean[n];
            if (tryBoy(i)) count++;
        }
        return count;
    }
}
