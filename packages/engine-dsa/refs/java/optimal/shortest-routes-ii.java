import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges, int[][] queries) {
        long INF = Long.MAX_VALUE / 4;
        long[][] d = new long[n + 1][n + 1];
        for (long[] row : d) Arrays.fill(row, INF);
        for (int i = 1; i <= n; i++) d[i][i] = 0;
        for (int[] e : edges) if (e[2] < d[e[0]][e[1]]) { d[e[0]][e[1]] = e[2]; d[e[1]][e[0]] = e[2]; }
        for (int m = 1; m <= n; m++)
            for (int i = 1; i <= n; i++)
                for (int j = 1; j <= n; j++)
                    if (d[i][m] + d[m][j] < d[i][j]) d[i][j] = d[i][m] + d[m][j];
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            long v = d[queries[q][0]][queries[q][1]];
            out[q] = v >= INF ? -1 : (int) v;
        }
        return out;
    }
}
