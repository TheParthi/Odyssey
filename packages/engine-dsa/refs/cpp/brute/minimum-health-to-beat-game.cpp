int solve(vector<int>& damage, int armor) {
    long long best = LLONG_MAX;
    int n = damage.size();
    for (int use = 0; use < n; use++) {
        long long lost = 0;
        for (int i = 0; i < n; i++) lost += i == use ? max(0, damage[i] - armor) : damage[i];
        best = min(best, lost);
    }
    return (int)(best + 1);
}
