bool placeBounded(long long sum, long long low, long long high, long long span, const vector<int>& a, vector<bool>& used, vector<int>& out) {
    if (high - low >= span) return false;
    for (size_t k = 0; k < a.size(); k++) {
        if (used[k] || (k > 0 && a[k] == a[k - 1] && !used[k - 1])) continue;
        used[k] = true;
        out.push_back(a[k]);
        long long s = sum + a[k];
        if (placeBounded(s, min(low, s), max(high, s), span, a, used, out)) return true;
        out.pop_back();
        used[k] = false;
    }
    return out.size() == a.size();
}

vector<int> solve(vector<int>& nums) {
    long long lo = *min_element(nums.begin(), nums.end());
    long long hi = *max_element(nums.begin(), nums.end());
    vector<int> a = nums;
    sort(a.begin(), a.end());
    vector<bool> used(a.size(), false);
    vector<int> out;
    if (placeBounded(0, 0, 0, hi - lo, a, used, out)) return out;
    return {};
}
