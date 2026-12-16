static int fibMemo(int k, unordered_map<int, int>& memo) {
    if (k <= 1) return k;
    auto it = memo.find(k);
    if (it != memo.end()) return it->second;
    int value = fibMemo(k - 1, memo) + fibMemo(k - 2, memo);
    memo[k] = value;
    return value;
}

int solve(int n) {
    unordered_map<int, int> memo;
    return fibMemo(n, memo);
}
