import java.util.*;

class Solution {
    int[][] fl, dy, memo; int n, k;
    int go(int city, int week) {
        if (week == k) return 0;
        if (memo[city][week] != -1) return memo[city][week];
        int best = 0;
        for (int next = 0; next < n; next++)
            if (next == city || fl[city][next] == 1) best = Math.max(best, dy[next][week] + go(next, week + 1));
        return memo[city][week] = best;
    }
    public int solve(int[][] flights, int[][] days) {
        fl = flights; dy = days; n = flights.length; k = days[0].length;
        memo = new int[n][k]; for (int[] r : memo) Arrays.fill(r, -1);
        return go(0, 0);
    }
}
