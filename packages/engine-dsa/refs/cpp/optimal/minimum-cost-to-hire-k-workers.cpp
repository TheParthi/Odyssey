double solve(vector<int>& quality, vector<int>& wage, int k) {
    int n = quality.size();
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int a, int b) { return (long long)wage[a] * quality[b] < (long long)wage[b] * quality[a]; });
    priority_queue<int> heap;
    long long sum = 0;
    double best = 1e300;
    for (int c : idx) {
        heap.push(quality[c]);
        sum += quality[c];
        if ((int)heap.size() > k) { sum -= heap.top(); heap.pop(); }
        if ((int)heap.size() == k) best = min(best, (double)wage[c] / quality[c] * sum);
    }
    return best;
}
