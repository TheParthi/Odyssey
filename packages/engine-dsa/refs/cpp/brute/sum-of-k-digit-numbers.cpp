int solve(int l, int r, int k) {
    const long long M = 1000000007LL;
    long long m = r - l + 1;
    long long digitSum = (long long)(l + r) * m / 2 % M;
    long long count = 1, sum = 0;
    for (int p = 0; p < k; p++) {
        sum = (sum * (10 * m % M) + digitSum * count) % M;
        count = count * m % M;
    }
    return (int)sum;
}
