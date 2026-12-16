import java.util.*;

class Solution {
    int best;
    int[] loads;
    void assign(int[] order, int i) {
        if (i == order.length) {
            int mx = 0;
            for (int l : loads) mx = Math.max(mx, l);
            best = Math.min(best, mx);
            return;
        }
        for (int w = 0; w < loads.length; w++) {
            if (loads[w] + order[i] >= best) continue;
            loads[w] += order[i];
            assign(order, i + 1);
            loads[w] -= order[i];
            if (loads[w] == 0) break;
        }
    }
    public int solve(int[] jobs, int k) {
        Integer[] o = new Integer[jobs.length];
        for (int i = 0; i < jobs.length; i++) o[i] = jobs[i];
        Arrays.sort(o, Collections.reverseOrder());
        int[] order = new int[jobs.length];
        best = 0;
        for (int i = 0; i < o.length; i++) { order[i] = o[i]; best += o[i]; }
        loads = new int[k];
        assign(order, 0);
        return best;
    }
}
