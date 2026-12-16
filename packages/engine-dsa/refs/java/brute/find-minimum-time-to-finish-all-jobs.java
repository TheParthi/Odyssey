import java.util.*;

class Solution {
    int best = Integer.MAX_VALUE;
    int[] loads;
    void assign(int[] jobs, int i) {
        if (i == jobs.length) {
            int mx = 0;
            for (int l : loads) mx = Math.max(mx, l);
            best = Math.min(best, mx);
            return;
        }
        for (int w = 0; w < loads.length; w++) {
            loads[w] += jobs[i];
            assign(jobs, i + 1);
            loads[w] -= jobs[i];
        }
    }
    public int solve(int[] jobs, int k) {
        loads = new int[k];
        assign(jobs, 0);
        return best;
    }
}
