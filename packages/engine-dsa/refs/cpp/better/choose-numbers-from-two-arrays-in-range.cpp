static long long waysCNM(vector<int>& a, vector<int>& b, int i, int diff, map<pair<int, int>, long long>& memo) {
    const long long MOD = 1000000007LL;
    if (i == (int)a.size()) return 0;
    auto key = make_pair(i, diff);
    auto it = memo.find(key);
    if (it != memo.end()) return it->second;
    long long total = 0;
    int ds[2] = {a[i], -b[i]};
    for (int d : ds) {
        if (diff + d == 0) total = (total + 1) % MOD;
        total = (total + waysCNM(a, b, i + 1, diff + d, memo)) % MOD;
    }
    memo[key] = total;
    return total;
}

int solve(vector<int>& nums1, vector<int>& nums2) {
    const long long MOD = 1000000007LL;
    map<pair<int, int>, long long> memo;
    long long count = 0;
    for (int l = 0; l < (int)nums1.size(); l++) count = (count + waysCNM(nums1, nums2, l, 0, memo)) % MOD;
    return (int)count;
}
