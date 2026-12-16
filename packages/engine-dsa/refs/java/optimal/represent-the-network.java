import java.util.*;

class Solution {
    public String[] solve(int n, int[][] edges) {
        int[][] matrix = new int[n][n];
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { matrix[e[0]][e[1]] = 1; adj.get(e[0]).add(e[1]); }
        String[] lines = new String[2 * n];
        for (int i = 0; i < n; i++) {
            StringBuilder sb = new StringBuilder();
            for (int j = 0; j < n; j++) { if (j > 0) sb.append(' '); sb.append(matrix[i][j]); }
            lines[i] = sb.toString();
        }
        for (int i = 0; i < n; i++) {
            Collections.sort(adj.get(i));
            StringBuilder sb = new StringBuilder(i + ":");
            for (int v : adj.get(i)) sb.append(' ').append(v);
            lines[n + i] = sb.toString();
        }
        return lines;
    }
}
