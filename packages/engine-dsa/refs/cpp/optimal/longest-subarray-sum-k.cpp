int solve(vector<int>& nums, int k) {
    unordered_map<long long, int> first;
    first[0] = -1;
    long long sum = 0;
    int best = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        sum += nums[i];
        auto it = first.find(sum - k);
        if (it != first.end()) best = max(best, i - it->second);
        if (!first.count(sum)) first[sum] = i;
    }
    return best;
}
