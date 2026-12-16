static const int CN_TURN[10] = { 0, 1, -1, -1, -1, -1, 9, -1, 8, 6 };
static void cnBuild(long long num, long long rot, long long place, long long n, int& count) {
    static const int digits[5] = { 0, 1, 6, 8, 9 };
    if (num != rot) count++;
    for (int d : digits) {
        long long next = num * 10 + d;
        if (next > n) break;
        cnBuild(next, CN_TURN[d] * place + rot, place * 10, n, count);
    }
}

int solve(int n) {
    int count = 0;
    for (int d : { 1, 6, 8, 9 }) {
        if (d > n) break;
        cnBuild(d, CN_TURN[d], 10, n, count);
    }
    return count;
}
