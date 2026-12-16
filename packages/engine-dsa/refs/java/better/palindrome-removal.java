import java.util.*;

class Solution {
    int[] a; int[][] memo;
    int f(int i, int j) {
        if (i > j) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        int best = 1 + f(i + 1, j);
        if (i + 1 <= j && a[i] == a[i + 1]) best = Math.min(best, 1 + f(i + 2, j));
        for (int k = i + 2; k <= j; k++) if (a[i] == a[k]) best = Math.min(best, f(i + 1, k - 1) + f(k + 1, j));
        return memo[i][j] = best;
    }
    public int solve(int[] arr) {
        a = arr; int n = arr.length;
        memo = new int[n][n]; for (int[] r : memo) Arrays.fill(r, -1);
        return f(0, n - 1);
    }
}
