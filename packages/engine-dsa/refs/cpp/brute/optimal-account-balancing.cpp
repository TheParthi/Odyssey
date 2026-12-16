static int settleOAB(vector<long long>& debts, int start) {
    int best = INT_MAX / 2;
    while (start < (int)debts.size() && debts[start] == 0) start++;
    if (start == (int)debts.size()) return 0;
    for (int j = start + 1; j < (int)debts.size(); j++) {
        if (debts[j] * debts[start] < 0) {
            debts[j] += debts[start];
            best = min(best, 1 + settleOAB(debts, start + 1));
            debts[j] -= debts[start];
        }
    }
    return best;
}

int solve(vector<vector<int>>& transactions) {
    vector<long long> bal(12, 0);
    for (auto& t : transactions) { bal[t[0]] += t[2]; bal[t[1]] -= t[2]; }
    vector<long long> debts;
    for (long long b : bal) if (b != 0) debts.push_back(b);
    return settleOAB(debts, 0);
}
