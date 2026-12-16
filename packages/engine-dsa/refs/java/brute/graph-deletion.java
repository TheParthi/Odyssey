import java.util.*;

class Solution {
    public int[] solve(int[][] matrix, int[] queries) {
        int n = matrix.length;
        boolean[] gone = new boolean[n];
        int[] ans = new int[queries.length];
        for (int t = 0; t < queries.length; t++) {
            List<Integer> alive = new ArrayList<>();
            for (int v = 0; v < n; v++) if (!gone[v]) alive.add(v);
            int[][] d = new int[n][];
            for (int i = 0; i < n; i++) d[i] = matrix[i].clone();
            for (int m : alive) for (int i : alive) for (int j : alive)
                if (d[i][m] + d[m][j] < d[i][j]) d[i][j] = d[i][m] + d[m][j];
            int sum = 0;
            for (int i : alive) for (int j : alive) sum += d[i][j];
            ans[t] = sum;
            gone[queries[t]] = true;
        }
        return ans;
    }
}
