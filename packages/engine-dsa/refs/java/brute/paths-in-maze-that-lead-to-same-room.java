import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        boolean[][] joined = new boolean[n][n];
        for (int[] e : edges) {
            joined[e[0]][e[1]] = true;
            joined[e[1]][e[0]] = true;
        }
        int count = 0;
        for (int a = 0; a < n; a++)
            for (int b = a + 1; b < n; b++)
                for (int c = b + 1; c < n; c++)
                    if (joined[a][b] && joined[b][c] && joined[a][c]) count++;
        return count;
    }
}
