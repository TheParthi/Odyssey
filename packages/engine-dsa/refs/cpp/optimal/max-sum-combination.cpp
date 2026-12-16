vector<int> solve(vector<int>& nums1, vector<int>& nums2, int k) {
    vector<int> a = nums1, b = nums2;
    sort(a.rbegin(), a.rend());
    sort(b.rbegin(), b.rend());
    int n = a.size(), m = b.size();
    priority_queue<array<int, 3>> heap;
    set<pair<int, int>> seen = {{0, 0}};
    heap.push({a[0] + b[0], 0, 0});
    vector<int> out;
    while ((int)out.size() < k) {
        auto [sum, i, j] = heap.top();
        heap.pop();
        out.push_back(sum);
        for (auto [x, y] : {pair<int, int>{i + 1, j}, pair<int, int>{i, j + 1}}) {
            if (x < n && y < m && !seen.count({x, y})) {
                seen.insert({x, y});
                heap.push({a[x] + b[y], x, y});
            }
        }
    }
    return out;
}
