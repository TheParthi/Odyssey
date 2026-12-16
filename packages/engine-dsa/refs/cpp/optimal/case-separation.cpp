int solve(string& s) {
    int cost = 0;
    for (char ch : s) if (ch < 'a') cost++;
    int best = cost;
    for (char ch : s) {
        cost += ch >= 'a' ? 1 : -1;
        best = min(best, cost);
    }
    return best;
}
