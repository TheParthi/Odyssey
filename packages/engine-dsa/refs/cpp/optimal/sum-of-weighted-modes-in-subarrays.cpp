long long solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    // top = highest count, ties broken by the smaller value
    auto after = [](const pair<int, int>& a, const pair<int, int>& b) {
        return a.first < b.first || (a.first == b.first && a.second > b.second);
    };
    priority_queue<pair<int, int>, vector<pair<int, int>>, decltype(after)> heap(after);
    long long total = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        int c = ++count[nums[i]];
        heap.push({c, nums[i]});
        if (i >= k) {
            int out = nums[i - k];
            int oc = --count[out];
            if (oc > 0) heap.push({oc, out});
        }
        if (i >= k - 1) {
            while (true) {
                auto it = count.find(heap.top().second);
                int cur = it == count.end() ? 0 : it->second;
                if (heap.top().first == cur) break;
                heap.pop();
            }
            total += (long long)heap.top().first * heap.top().second;
        }
    }
    return total;
}
