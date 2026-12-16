bool solve(vector<string>& dict) {
    typedef unsigned long long u64;
    const u64 MOD = (1ULL << 61) - 1;
    auto mulmod = [&](u64 a, u64 b) { return (u64)((__uint128_t)a * b % MOD); };
    int m = dict[0].size();
    vector<u64> hashes;
    for (auto& w : dict) {
        u64 h = 0;
        for (int j = 0; j < m; j++) h = (mulmod(h, 27) + (u64)(w[j] - 96)) % MOD;
        hashes.push_back(h);
    }
    u64 pow = 1;
    for (int j = m - 1; j >= 0; j--) {
        unordered_set<u64> seen;
        for (size_t k = 0; k < dict.size(); k++) {
            u64 masked = (hashes[k] + MOD - mulmod((u64)(dict[k][j] - 96), pow)) % MOD;
            if (!seen.insert(masked).second) return true;
        }
        pow = mulmod(pow, 27);
    }
    return false;
}
