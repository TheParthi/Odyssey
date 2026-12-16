int solve(vector<int>& jobs, int k) {
    vector<int> order(jobs);
    sort(order.rbegin(), order.rend());
    vector<int> loads(k, 0);
    int best = 0;
    for (int x : order) best += x;
    function<void(int)> assign = [&](int i) {
        if (i == (int)order.size()) {
            best = min(best, *max_element(loads.begin(), loads.end()));
            return;
        }
        for (int w = 0; w < k; w++) {
            if (loads[w] + order[i] >= best) continue;
            loads[w] += order[i];
            assign(i + 1);
            loads[w] -= order[i];
            if (loads[w] == 0) break;
        }
    };
    assign(0);
    return best;
}
