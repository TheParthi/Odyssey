import java.util.*;

class Solution {
    private int[] weights, values;
    private int[][] memo;

    private int best(int i, int w) {
        if (i < 0) return 0;
        if (memo[i][w] != -1) return memo[i][w];
        return memo[i][w] = Math.max(best(i - 1, w), weights[i] <= w ? values[i] + best(i - 1, w - weights[i]) : 0);
    }

    public int solve(int[] weights, int[] values, int capacity) {
        this.weights = weights;
        this.values = values;
        memo = new int[weights.length][capacity + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return best(weights.length - 1, capacity);
    }
}
