int solve(vector<int>& jobs, int k) {
    vector<int> loads(k, 0);
    int best = INT_MAX;
    function<void(int)> assign = [&](int i) {
        if (i == (int)jobs.size()) {
            best = min(best, *max_element(loads.begin(), loads.end()));
            return;
        }
        for (int w = 0; w < k; w++) {
            loads[w] += jobs[i];
            assign(i + 1);
            loads[w] -= jobs[i];
        }
    };
    assign(0);
    return best;
}
