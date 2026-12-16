int solve(vector<int>& nums) {
    typedef long long ll_t;
    const ll_t MOD = 1000000007LL;
    auto c2 = [](ll_t k) { return k * (k - 1) / 2; };
    int n = nums.size();
    unordered_map<int, ll_t> left, right;
    for (int x : nums) right[x]++;
    ll_t ll = 0, rr = 0, lr = 0, llr = 0, lrr = 0;
    for (auto& p : right) rr += p.second * p.second;
    ll_t count = 0;
    for (int i = 0; i < n; i++) {
        int v = nums[i];
        ll_t lv = left.count(v) ? left[v] : 0;
        ll_t rv = right[v] - 1;
        ll -= lv * lv;
        rr -= (rv + 1) * (rv + 1);
        lr -= lv * (rv + 1);
        llr -= lv * lv * (rv + 1);
        lrr -= lv * (rv + 1) * (rv + 1);
        ll_t ln = i - lv;
        ll_t rn = n - 1 - i - rv;
        ll_t atLeastTwo = c2(i) * c2(n - 1 - i) - c2(ln) * c2(rn) - lv * ln * c2(rn) - c2(ln) * rv * rn;
        ll_t pairsR = c2(rn) - (rr - rn) / 2;
        ll_t pairsL = c2(ln) - (ll - ln) / 2;
        ll_t fromLeft = lv * (pairsR * ln - rn * lr + lrr);
        ll_t fromRight = rv * (pairsL * rn - ln * lr + llr);
        count = ((count + atLeastTwo % MOD + fromLeft % MOD + fromRight % MOD) % MOD + MOD) % MOD;
        left[v] = lv + 1;
        right[v] = rv;
        ll += (lv + 1) * (lv + 1);
        rr += rv * rv;
        lr += (lv + 1) * rv;
        llr += (lv + 1) * (lv + 1) * rv;
        lrr += (lv + 1) * rv * rv;
    }
    return (int)count;
}
