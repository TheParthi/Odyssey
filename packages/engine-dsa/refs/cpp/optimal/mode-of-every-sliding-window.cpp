vector<int> solve(vector<int>& nums, int k) {
    unordered_map<int, int> cnt;
    priority_queue<pair<int, int>> heap;  // (freq, -value): top = highest freq, then smallest value
    vector<int> out;
    for (int i = 0; i < (int)nums.size(); i++) {
        int c = ++cnt[nums[i]];
        heap.push({c, -nums[i]});
        if (i >= k) {
            int old = nums[i - k];
            int co = --cnt[old];
            if (co > 0) heap.push({co, -old});
        }
        if (i >= k - 1) {
            while (heap.top().first != cnt[-heap.top().second]) heap.pop();
            out.push_back(-heap.top().second);
        }
    }
    return out;
}
