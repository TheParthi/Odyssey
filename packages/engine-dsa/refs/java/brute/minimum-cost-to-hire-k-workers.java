import java.util.*;

class Solution {
    double best = Double.POSITIVE_INFINITY;
    int[] quality, wage;
    int k;
    void pick(int start, int count, long sumQ, double ratio) {
        if (count == k) { best = Math.min(best, ratio * sumQ); return; }
        for (int i = start; i < quality.length; i++)
            pick(i + 1, count + 1, sumQ + quality[i], Math.max(ratio, (double) wage[i] / quality[i]));
    }
    public double solve(int[] quality, int[] wage, int k) {
        this.quality = quality; this.wage = wage; this.k = k;
        pick(0, 0, 0, 0);
        return best;
    }
}
