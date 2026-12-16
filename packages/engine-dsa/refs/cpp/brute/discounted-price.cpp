double solve(int P, int D) {
    long long off = 0;
    for (int k = 0; k < D; k++) off += P;
    long long pay = 100LL * P - off;
    return pay / 100.0;
}
