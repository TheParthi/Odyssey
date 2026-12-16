class Solution {
    int[] jobs, workers; boolean[] used; int n; long best = Long.MAX_VALUE;
    void assign(int k, long worst) {
        if (k == n) { best = Math.min(best, worst); return; }
        for (int w = 0; w < n; w++) {
            if (!used[w]) {
                used[w] = true;
                assign(k + 1, Math.max(worst, (jobs[k] + (long) workers[w] - 1) / workers[w]));
                used[w] = false;
            }
        }
    }
    public int solve(int[] jobs, int[] workers) {
        this.jobs = jobs; this.workers = workers; n = jobs.length; used = new boolean[n];
        assign(0, 0);
        return (int) best;
    }
}
