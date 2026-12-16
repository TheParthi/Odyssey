static long long countHCB(int k, int left) {
    if (left == 0) return 1;
    if (3 * k - 1 > left) return 0;
    return countHCB(k + 1, left - (3 * k - 1)) + countHCB(k + 1, left);
}

long long solve(int n) { return countHCB(1, n); }
