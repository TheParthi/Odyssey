import java.util.*;

class Solution {
    int n, w, best = 0;
    int[] weights, values;
    void pick(int i, long load, int worth) {
        if (load > w) return;
        if (i == n) { best = Math.max(best, worth); return; }
        pick(i + 1, load + weights[i], worth + values[i]);
        pick(i + 1, load, worth);
    }
    public int solve(int n, int w, int[] weights, int[] values) {
        this.n = n; this.w = w; this.weights = weights; this.values = values;
        pick(0, 0, 0);
        return best;
    }
}
