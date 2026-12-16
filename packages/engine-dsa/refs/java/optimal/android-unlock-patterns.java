import java.util.*;

class Solution {
    private int[][] skip = new int[10][10];
    private boolean[] used = new boolean[10];
    private int m, n;

    private int walk(int cur, int len) {
        int total = len >= m ? 1 : 0;
        if (len == n) return total;
        used[cur] = true;
        for (int next = 1; next <= 9; next++)
            if (!used[next] && (skip[cur][next] == 0 || used[skip[cur][next]])) total += walk(next, len + 1);
        used[cur] = false;
        return total;
    }

    public int solve(int m, int n) {
        this.m = m; this.n = n;
        int[][] pairs = { {1,3,2}, {4,6,5}, {7,9,8}, {1,7,4}, {2,8,5}, {3,9,6}, {1,9,5}, {3,7,5} };
        for (int[] p : pairs) { skip[p[0]][p[1]] = p[2]; skip[p[1]][p[0]] = p[2]; }
        return 4 * walk(1, 1) + 4 * walk(2, 1) + walk(5, 1);
    }
}
