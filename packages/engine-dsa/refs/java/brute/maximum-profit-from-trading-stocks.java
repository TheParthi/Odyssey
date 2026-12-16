import java.util.*;

class Solution {
    private int[] present, future;

    public int solve(int[] present, int[] future, int budget) {
        this.present = present;
        this.future = future;
        return pick(0, budget);
    }

    private int pick(int i, int left) {
        if (i == present.length) return 0;
        int best = pick(i + 1, left);
        if (present[i] <= left) best = Math.max(best, future[i] - present[i] + pick(i + 1, left - present[i]));
        return best;
    }
}
