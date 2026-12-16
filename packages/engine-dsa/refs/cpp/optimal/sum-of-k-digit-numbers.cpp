static const long long MODK = 1000000007LL;
static long long powerK(long long base, long long exp) {
    long long result = 1, b = base % MODK;
    while (exp > 0) {
        if (exp & 1) result = result * b % MODK;
        b = b * b % MODK;
        exp >>= 1;
    }
    return result;
}
int solve(int l, int r, int k) {
    long long m = r - l + 1;
    long long digitSum = ((long long)(l + r) * m / 2) % MODK;
    long long ways = powerK(m, k - 1);
    long long ones = (powerK(10, k) - 1 + MODK) % MODK * 111111112LL % MODK;
    return (int)(digitSum * ways % MODK * ones % MODK);
}
