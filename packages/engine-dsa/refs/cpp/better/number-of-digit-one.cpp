static long long countDOM(const vector<int>& digits, int pos, int ones, bool tight, map<pair<int, int>, long long>& memo) {
    if (pos == (int)digits.size()) return ones;
    auto key = make_pair(pos, ones);
    if (!tight) { auto it = memo.find(key); if (it != memo.end()) return it->second; }
    int top = tight ? digits[pos] : 9;
    long long total = 0;
    for (int d = 0; d <= top; d++) total += countDOM(digits, pos + 1, ones + (d == 1 ? 1 : 0), tight && d == top, memo);
    if (!tight) memo[key] = total;
    return total;
}

int solve(int n) {
    string s = to_string(n);
    vector<int> digits;
    for (char c : s) digits.push_back(c - '0');
    map<pair<int, int>, long long> memo;
    return (int)countDOM(digits, 0, 0, true, memo);
}
