import java.util.*;

class Solution {
    private int x;
    private int[] weights;
    private List<Long> loads;
    private int best;

    public int solve(int x, int[] weights) {
        this.x = x;
        this.weights = weights;
        loads = new ArrayList<>();
        best = weights.length;
        place(0);
        return best;
    }

    private void place(int i) {
        if (i == weights.length) {
            best = Math.min(best, loads.size());
            return;
        }
        for (int r = 0; r < loads.size(); r++) {
            if (loads.get(r) + weights[i] <= x) {
                loads.set(r, loads.get(r) + weights[i]);
                place(i + 1);
                loads.set(r, loads.get(r) - weights[i]);
            }
        }
        loads.add((long) weights[i]);
        place(i + 1);
        loads.remove(loads.size() - 1);
    }
}
