static void assignFJB(vector<int>& jobs, vector<int>& workers, vector<bool>& used, int k, long long worst, long long& best) {
    int n = jobs.size();
    if (k == n) { best = min(best, worst); return; }
    for (int w = 0; w < n; w++) {
        if (!used[w]) {
            used[w] = true;
            assignFJB(jobs, workers, used, k + 1, max(worst, (jobs[k] + (long long)workers[w] - 1) / workers[w]), best);
            used[w] = false;
        }
    }
}

int solve(vector<int>& jobs, vector<int>& workers) {
    vector<bool> used(jobs.size(), false);
    long long best = LLONG_MAX;
    assignFJB(jobs, workers, used, 0, 0, best);
    return (int)best;
}
