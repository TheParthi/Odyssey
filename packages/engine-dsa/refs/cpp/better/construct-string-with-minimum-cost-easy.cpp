static long long cheapestCSM(const string& target, vector<string>& words, vector<int>& costs, int i, vector<long long>& memo, vector<bool>& done) {
    if (i == (int)target.size()) return 0;
    if (done[i]) return memo[i];
    long long best = -1;
    for (int w = 0; w < (int)words.size(); w++) {
        if (target.compare(i, words[w].size(), words[w]) == 0) {
            long long rest = cheapestCSM(target, words, costs, i + words[w].size(), memo, done);
            if (rest != -1 && (best == -1 || costs[w] + rest < best)) best = costs[w] + rest;
        }
    }
    done[i] = true;
    return memo[i] = best;
}

int solve(string target, vector<string>& words, vector<int>& costs) {
    vector<long long> memo(target.size() + 1, 0);
    vector<bool> done(target.size() + 1, false);
    return (int)cheapestCSM(target, words, costs, 0, memo, done);
}
