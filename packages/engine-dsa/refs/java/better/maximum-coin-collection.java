import java.util.*;

class Solution {
    private int[] lane1, lane2;
    private Long[][][] memo;

    public int solve(int[] lane1, int[] lane2) {
        this.lane1 = lane1;
        this.lane2 = lane2;
        int n = lane1.length;
        memo = new Long[n][2][3];
        long best = Long.MIN_VALUE;
        for (int s = n - 1; s >= 0; s--) best = Math.max(best, Math.max(ride(s, 0, 2), ride(s, 1, 1)));
        return (int) best;
    }

    private long ride(int i, int lane, int k) {
        if (memo[i][lane][k] != null) return memo[i][lane][k];
        long v = lane == 0 ? lane1[i] : lane2[i];
        if (i == lane1.length - 1) return v;
        long go = Math.max(0, ride(i + 1, lane, k));
        if (k > 0) go = Math.max(go, ride(i + 1, 1 - lane, k - 1));
        memo[i][lane][k] = v + go;
        return v + go;
    }
}
