import java.util.*;

class Solution {
    public int[] solve(int n, int[][] roads, String[] names, String[] target) {
        int m = target.length;
        List<List<Integer>> adj = new ArrayList<>();
        boolean[][] link = new boolean[n][n];
        for (int v = 0; v < n; v++) adj.add(new ArrayList<>());
        for (int[] r : roads) { adj.get(r[0]).add(r[1]); adj.get(r[1]).add(r[0]); link[r[0]][r[1]] = link[r[1]][r[0]] = true; }
        int[][] dp = new int[m][n];
        for (int v = 0; v < n; v++) dp[m - 1][v] = names[v].equals(target[m - 1]) ? 0 : 1;
        for (int i = m - 2; i >= 0; i--)
            for (int v = 0; v < n; v++) {
                int rest = m;
                for (int u : adj.get(v)) rest = Math.min(rest, dp[i + 1][u]);
                dp[i][v] = (names[v].equals(target[i]) ? 0 : 1) + rest;
            }
        int[] path = new int[m];
        int need = m + 1;
        for (int v = 0; v < n; v++) if (dp[0][v] < need) { need = dp[0][v]; path[0] = v; }
        for (int i = 1; i < m; i++) {
            int v = path[i - 1];
            need = dp[i - 1][v] - (names[v].equals(target[i - 1]) ? 0 : 1);
            int u = 0;
            while (u < n && !(link[v][u] && dp[i][u] == need)) u++;
            path[i] = u;
        }
        return path;
    }
}
