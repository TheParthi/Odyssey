int solve(int k, int w, vector<int>& profits, vector<int>& capital) {
    int n = profits.size();
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int a, int b) { return capital[a] < capital[b]; });
    priority_queue<int> heap;
    int p = 0;
    for (int r = 0; r < k; r++) {
        while (p < n && capital[idx[p]] <= w) heap.push(profits[idx[p++]]);
        if (heap.empty()) break;
        w += heap.top(); heap.pop();
    }
    return w;
}
