double solve(int P, int D) {
    long long cents = (long long)P * (100 - D);
    return cents / 100.0;
}
