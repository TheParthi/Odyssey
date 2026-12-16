static long long growGood(int len, int minLength, int maxLength, int oneGroup, int zeroGroup) {
    const long long MOD = 1000000007LL;
    long long count = len >= minLength ? 1 : 0;
    if (len + oneGroup <= maxLength) count = (count + growGood(len + oneGroup, minLength, maxLength, oneGroup, zeroGroup)) % MOD;
    if (len + zeroGroup <= maxLength) count = (count + growGood(len + zeroGroup, minLength, maxLength, oneGroup, zeroGroup)) % MOD;
    return count;
}

int solve(int minLength, int maxLength, int oneGroup, int zeroGroup) {
    return (int)growGood(0, minLength, maxLength, oneGroup, zeroGroup);
}
