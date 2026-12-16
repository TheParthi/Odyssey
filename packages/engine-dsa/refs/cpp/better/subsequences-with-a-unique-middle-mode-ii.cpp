static const long long MOD = 1000000007LL;

static long long c2(long long k) {
    return (k * (k - 1) / 2) % MOD;
}

static long long norm(long long x) {
    x %= MOD;
    return x < 0 ? x + MOD : x;
}

int solve(vector<int>& nums) {
    int n = nums.size();
    unordered_map<int, long long> left;
    unordered_map<int, long long> right;
    for (int x : nums) {
        right[x]++;
    }
    long long count = 0;
    for (int i = 0; i < n; i++) {
        int v = nums[i];
        right[v]--;
        long long lv = left.count(v) ? left[v] : 0;
        long long rv = right[v];
        long long ln = i - lv;
        long long rn = n - 1 - i - rv;
        long long atLeastTwo = c2(i) * c2(n - 1 - i) % MOD;
        atLeastTwo = norm(atLeastTwo - c2(ln) * c2(rn) % MOD);
        atLeastTwo = norm(atLeastTwo - lv * ln % MOD * c2(rn) % MOD);
        atLeastTwo = norm(atLeastTwo - c2(ln) * rv % MOD * rn % MOD);
        long long pairsR = c2(rn);
        for (auto& [u, k] : right) {
            if (u != v) {
                pairsR = norm(pairsR - c2(k));
            }
        }
        long long pairsL = c2(ln);
        for (auto& [u, k] : left) {
            if (u != v) {
                pairsL = norm(pairsL - c2(k));
            }
        }
        long long oneMore = 0;
        for (auto& [u, k] : left) {
            if (u != v) {
                auto it = right.find(u);
                long long ru = it == right.end() ? 0 : it->second;
                long long inner = norm(pairsR - ru * (rn - ru) % MOD);
                oneMore = (oneMore + lv * k % MOD * inner) % MOD;
            }
        }
        for (auto& [u, k] : right) {
            if (u != v) {
                auto it = left.find(u);
                long long lu = it == left.end() ? 0 : it->second;
                long long inner = norm(pairsL - lu * (ln - lu) % MOD);
                oneMore = (oneMore + rv * k % MOD * inner) % MOD;
            }
        }
        count = (count + atLeastTwo + oneMore) % MOD;
        left[v] = lv + 1;
    }
    return (int)count;
}
