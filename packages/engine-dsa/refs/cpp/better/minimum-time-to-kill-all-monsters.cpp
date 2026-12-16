static long long fightKMM(vector<int>& p, int mask, int gain, vector<long long>& memo) {
    int n = p.size();
    if (gain == n + 1) return 0;
    if (memo[mask] != -1) return memo[mask];
    long long best = -1;
    for (int i = 0; i < n; i++) {
        if (((mask >> i) & 1) == 0) {
            long long total = (p[i] + gain - 1LL) / gain + fightKMM(p, mask | (1 << i), gain + 1, memo);
            if (best == -1 || total < best) best = total;
        }
    }
    return memo[mask] = best;
}

long long solve(vector<int>& power) { vector<long long> memo(1 << power.size(), -1); return fightKMM(power, 0, 1, memo); }
