vector<vector<int>> solve(vector<int>& nums1, vector<int>& nums2, int k) {
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> heap;
    for (int i = 0; i < (int)nums1.size() && i < k; i++) heap.push({nums1[i] + nums2[0], i, 0});
    vector<vector<int>> out;
    while ((int)out.size() < k) {
        auto [s, i, j] = heap.top(); heap.pop();
        out.push_back({nums1[i], nums2[j]});
        if (j + 1 < (int)nums2.size()) heap.push({nums1[i] + nums2[j + 1], i, j + 1});
    }
    return out;
}
