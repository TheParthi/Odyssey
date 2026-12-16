static bool twoPrimesIsPrime(int x) {
    for (int d = 2; d * d <= x; d++) {
        if (x % d == 0) return false;
    }
    return true;
}

bool solve(int n) {
    for (int a = 2; a <= n / 2; a++) {
        if (!twoPrimesIsPrime(a)) continue;
        if (twoPrimesIsPrime(n - a)) return true;
    }
    return false;
}
