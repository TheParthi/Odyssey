import java.util.*;

class Solution {
    private int[][] workers, bikes;
    private boolean[] used;

    public int solve(int[][] workers, int[][] bikes) {
        this.workers = workers;
        this.bikes = bikes;
        used = new boolean[bikes.length];
        return assign(0);
    }

    private int assign(int i) {
        if (i == workers.length) return 0;
        int best = Integer.MAX_VALUE;
        for (int j = 0; j < bikes.length; j++) {
            if (!used[j]) {
                int d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
                used[j] = true;
                best = Math.min(best, d + assign(i + 1));
                used[j] = false;
            }
        }
        return best;
    }
}
