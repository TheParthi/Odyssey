int bestTx(const vector<int>& t, size_t i, long long balance) {
    if (i == t.size()) return 0;
    int answer = bestTx(t, i + 1, balance);
    long long after = balance + t[i];
    if (after >= 0) answer = max(answer, 1 + bestTx(t, i + 1, after));
    return answer;
}

int solve(vector<int>& transactions) {
    return bestTx(transactions, 0, 0);
}
