vector<int> solve(vector<int>& arr, int k, int x) {
    priority_queue<pair<int, int>> heap;
    for (int v : arr) {
        heap.push({abs(v - x), v});
        if ((int)heap.size() > k) heap.pop();
    }
    vector<int> out;
    while (!heap.empty()) { out.push_back(heap.top().second); heap.pop(); }
    sort(out.begin(), out.end());
    return out;
}
