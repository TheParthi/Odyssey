static long long area(long long r) {
    return 314 * r * r / 100;
}

static long long area(long long l, long long b) {
    return l * b;
}

vector<int> solve(int r, int l, int b) {
    return {(int)area((long long)r), (int)area((long long)l, (long long)b)};
}
