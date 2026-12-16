long long solve(vector<int>& nums, int a, int b) {
    int n = nums.size();
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
    deque<int> dq;
    long long best = LLONG_MIN;
    for (int j = a; j <= n; j++) {
        int s = j - a;
        while (!dq.empty() && pre[dq.back()] >= pre[s]) dq.pop_back();
        dq.push_back(s);
        while (dq.front() < j - b) dq.pop_front();
        best = max(best, pre[j] - pre[dq.front()]);
    }
    return best;
}
