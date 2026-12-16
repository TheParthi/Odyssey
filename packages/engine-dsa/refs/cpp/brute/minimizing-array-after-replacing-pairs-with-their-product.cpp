static int shrinkArr(const vector<long long>& arr, int k) {
    int best = arr.size();
    for (size_t i = 0; i + 1 < arr.size(); i++) {
        if (arr[i] * arr[i + 1] <= k) {
            vector<long long> next(arr.begin(), arr.begin() + i);
            next.push_back(arr[i] * arr[i + 1]);
            next.insert(next.end(), arr.begin() + i + 2, arr.end());
            best = min(best, shrinkArr(next, k));
        }
    }
    return best;
}

int solve(vector<int>& nums, int k) {
    vector<long long> arr(nums.begin(), nums.end());
    return shrinkArr(arr, k);
}
