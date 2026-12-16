static void tryLockOrder(vector<int>& s, vector<bool>& taken, int placed, long long time, long long& best) {
    int n = s.size();
    if (placed == n) {
        if (time < best) best = time;
        return;
    }
    for (int i = 0; i < n; i++) {
        if (!taken[i]) {
            taken[i] = true;
            tryLockOrder(s, taken, placed + 1, time + ((long long)s[i] + placed) / (placed + 1), best);
            taken[i] = false;
        }
    }
}

int solve(vector<int>& strength) {
    vector<bool> taken(strength.size(), false);
    long long best = LLONG_MAX;
    tryLockOrder(strength, taken, 0, 0, best);
    return (int)best;
}
