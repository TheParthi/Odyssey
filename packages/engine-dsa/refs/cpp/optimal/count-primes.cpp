int solve(int n) {
    vector<bool> composite(max(n + 1, 0), false);
    int count = 0;
    for (int i = 2; i <= n; i++) {
        if (composite[i]) continue;
        count++;
        for (long long m = (long long)i * i; m <= n; m += i) composite[m] = true;
    }
    return count;
}
