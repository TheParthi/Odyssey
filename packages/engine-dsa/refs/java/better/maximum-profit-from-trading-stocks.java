import java.util.*;

class Solution {
    private int[] present, future;
    private int[][] memo;

    public int solve(int[] present, int[] future, int budget) {
        this.present = present;
        this.future = future;
        memo = new int[present.length][budget + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return pick(0, budget);
    }

    private int pick(int i, int left) {
        if (i == present.length) return 0;
        if (memo[i][left] != -1) return memo[i][left];
        int best = pick(i + 1, left);
        if (present[i] <= left) best = Math.max(best, future[i] - present[i] + pick(i + 1, left - present[i]));
        memo[i][left] = best;
        return best;
    }
}
