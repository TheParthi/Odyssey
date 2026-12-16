static long long growMemo(int len, int minLength, int maxLength, int oneGroup, int zeroGroup, vector<long long>& memo) {
    const long long MOD = 1000000007LL;
    if (memo[len] != -1) return memo[len];
    long long count = len >= minLength ? 1 : 0;
    if (len + oneGroup <= maxLength) count = (count + growMemo(len + oneGroup, minLength, maxLength, oneGroup, zeroGroup, memo)) % MOD;
    if (len + zeroGroup <= maxLength) count = (count + growMemo(len + zeroGroup, minLength, maxLength, oneGroup, zeroGroup, memo)) % MOD;
    memo[len] = count;
    return count;
}

int solve(int minLength, int maxLength, int oneGroup, int zeroGroup) {
    vector<long long> memo(maxLength + 1, -1);
    return (int)growMemo(0, minLength, maxLength, oneGroup, zeroGroup, memo);
}
