static int grundySRM(int m, vector<int>& memo) {
    if (m == 1) return 0;
    if (m == 2) return 1;
    if (memo[m] != -1) return memo[m];
    return memo[m] = (grundySRM(m - 2, memo) + 1) ^ (grundySRM(m - 1, memo) + 1);
}

bool solve(int n) { vector<int> memo(n + 1, -1); return grundySRM(n, memo) != 0; }
