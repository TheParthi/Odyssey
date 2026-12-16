class Solution {
    int[][] fl, dy; int n, k;
    int go(int city, int week) {
        if (week == k) return 0;
        int best = 0;
        for (int next = 0; next < n; next++)
            if (next == city || fl[city][next] == 1) best = Math.max(best, dy[next][week] + go(next, week + 1));
        return best;
    }
    public int solve(int[][] flights, int[][] days) { fl = flights; dy = days; n = flights.length; k = days[0].length; return go(0, 0); }
}
