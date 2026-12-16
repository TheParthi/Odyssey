import java.util.*;

class Solution {
    private int[] weights, values;

    private int best(int i, int w) {
        if (i < 0) return 0;
        return Math.max(best(i - 1, w), weights[i] <= w ? values[i] + best(i - 1, w - weights[i]) : 0);
    }

    public int solve(int[] weights, int[] values, int capacity) {
        this.weights = weights;
        this.values = values;
        return best(weights.length - 1, capacity);
    }
}
