static long long countHCM(int k, int left, map<pair<int, int>, long long>& memo) {
    if (left == 0) return 1;
    if (3 * k - 1 > left) return 0;
    auto key = make_pair(k, left);
    auto it = memo.find(key);
    if (it != memo.end()) return it->second;
    long long ways = countHCM(k + 1, left - (3 * k - 1), memo) + countHCM(k + 1, left, memo);
    memo[key] = ways;
    return ways;
}

long long solve(int n) {
    map<pair<int, int>, long long> memo;
    return countHCM(1, n, memo);
}
