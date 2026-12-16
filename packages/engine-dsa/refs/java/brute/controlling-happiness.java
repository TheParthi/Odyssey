class Solution {
    private int[][] days;

    public int solve(int[][] days) {
        this.days = days;
        return go(0, -1);
    }

    private int go(int d, int last) {
        if (d == days.length) return 0;
        int best = 0;
        for (int act = 0; act < 3; act++) {
            if (act == last) continue;
            best = Math.max(best, days[d][act] + go(d + 1, act));
        }
        return best;
    }
}
