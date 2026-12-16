static int shrinkMemo(const vector<long long>& arr, int k, map<vector<long long>, int>& memo) {
    auto it = memo.find(arr);
    if (it != memo.end()) return it->second;
    int best = arr.size();
    for (size_t i = 0; i + 1 < arr.size(); i++) {
        if (arr[i] * arr[i + 1] <= k) {
            vector<long long> next(arr.begin(), arr.begin() + i);
            next.push_back(arr[i] * arr[i + 1]);
            next.insert(next.end(), arr.begin() + i + 2, arr.end());
            best = min(best, shrinkMemo(next, k, memo));
        }
    }
    memo[arr] = best;
    return best;
}

int solve(vector<int>& nums, int k) {
    vector<long long> arr(nums.begin(), nums.end());
    map<vector<long long>, int> memo;
    return shrinkMemo(arr, k, memo);
}
