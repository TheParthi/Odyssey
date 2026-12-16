import java.util.*;

class Solution {
    int[] weights;
    int best(int i, int r1, int r2) {
        if (i == weights.length) return 0;
        int res = best(i + 1, r1, r2);
        if (weights[i] <= r1) res = Math.max(res, weights[i] + best(i + 1, r1 - weights[i], r2));
        if (weights[i] <= r2) res = Math.max(res, weights[i] + best(i + 1, r1, r2 - weights[i]));
        return res;
    }
    public int solve(int[] weights, int w1, int w2) {
        this.weights = weights;
        return best(0, w1, w2);
    }
}
