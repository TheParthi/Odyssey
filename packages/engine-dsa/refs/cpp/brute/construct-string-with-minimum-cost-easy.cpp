static long long cheapestCSB(const string& target, vector<string>& words, vector<int>& costs, int i) {
    if (i == (int)target.size()) return 0;
    long long best = -1;
    for (int w = 0; w < (int)words.size(); w++) {
        if (target.compare(i, words[w].size(), words[w]) == 0) {
            long long rest = cheapestCSB(target, words, costs, i + words[w].size());
            if (rest != -1 && (best == -1 || costs[w] + rest < best)) best = costs[w] + rest;
        }
    }
    return best;
}

int solve(string target, vector<string>& words, vector<int>& costs) { return (int)cheapestCSB(target, words, costs, 0); }
