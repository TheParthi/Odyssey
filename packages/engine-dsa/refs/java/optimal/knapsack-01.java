import java.util.*;

class Solution {
    public int solve(int[] weights, int[] values, int capacity) {
        int[] best = new int[capacity + 1];
        for (int i = 0; i < weights.length; i++) {
            for (int w = capacity; w >= weights[i]; w--) best[w] = Math.max(best[w], values[i] + best[w - weights[i]]);
        }
        return best[capacity];
    }
}
