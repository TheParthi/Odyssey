import java.util.*;

class Solution {
    private int[][] workers, bikes;
    private int[] memo;

    public int solve(int[][] workers, int[][] bikes) {
        this.workers = workers;
        this.bikes = bikes;
        memo = new int[1 << bikes.length];
        Arrays.fill(memo, -1);
        return assign(0, 0);
    }

    private int assign(int i, int mask) {
        if (i == workers.length) return 0;
        if (memo[mask] != -1) return memo[mask];
        int best = Integer.MAX_VALUE;
        for (int j = 0; j < bikes.length; j++) {
            if ((mask & (1 << j)) == 0) {
                int d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
                best = Math.min(best, d + assign(i + 1, mask | (1 << j)));
            }
        }
        memo[mask] = best;
        return best;
    }
}
