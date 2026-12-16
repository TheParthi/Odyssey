vector<int> solve(vector<int>& nums, int k) {
    vector<int> cnt(k + 1, 0);
    priority_queue<int, vector<int>, greater<int>> heap;
    for (int v = 0; v <= k; v++) heap.push(v);
    vector<int> res;
    int n = nums.size();
    for (int r = 0; r < n; r++) {
        if (nums[r] <= k) cnt[nums[r]]++;
        if (r >= k && nums[r - k] <= k) {
            if (--cnt[nums[r - k]] == 0) heap.push(nums[r - k]);
        }
        if (r >= k - 1) {
            while (cnt[heap.top()] > 0) heap.pop();
            res.push_back(heap.top());
        }
    }
    return res;
}
