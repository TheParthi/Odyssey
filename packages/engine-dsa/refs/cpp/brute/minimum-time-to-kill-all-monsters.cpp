static long long fightKMB(vector<int>& p, vector<bool>& killed, int gain) {
    int n = p.size();
    if (gain == n + 1) return 0;
    long long best = -1;
    for (int i = 0; i < n; i++) {
        if (!killed[i]) {
            long long days = (p[i] + gain - 1LL) / gain;
            killed[i] = true;
            long long total = days + fightKMB(p, killed, gain + 1);
            killed[i] = false;
            if (best == -1 || total < best) best = total;
        }
    }
    return best;
}

long long solve(vector<int>& power) { vector<bool> killed(power.size(), false); return fightKMB(power, killed, 1); }
