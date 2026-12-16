vector<vector<int>> solve(vector<int>& nums1, vector<int>& nums2, int k) {
    long long n2 = nums2.size();
    priority_queue<pair<long long, long long>> heap;
    for (long long i = 0; i < (long long)nums1.size(); i++)
        for (long long j = 0; j < n2; j++) {
            pair<long long, long long> item{(long long)nums1[i] + nums2[j], i * n2 + j};
            if ((int)heap.size() < k) heap.push(item);
            else if (item < heap.top()) { heap.pop(); heap.push(item); }
        }
    vector<vector<int>> out;
    while (!heap.empty()) {
        auto item = heap.top();
        heap.pop();
        out.push_back({nums1[item.second / n2], nums2[item.second % n2]});
    }
    reverse(out.begin(), out.end());
    return out;
}
