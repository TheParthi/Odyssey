int solve(vector<int>& nums) {
    map<int, long long> cnt;
    for (int x : nums) cnt[x]++;
    long long count = 0;
    for (auto& [a, ca] : cnt) for (auto& [b, cb] : cnt) for (auto& [c, cc] : cnt) {
        int s = a + b + c;
        int hits = (s % a == 0) + (s % b == 0) + (s % c == 0);
        if (hits != 1) continue;
        count += ca * (cb - (a == b)) * (cc - (a == c) - (b == c));
    }
    return (int)count;
}
