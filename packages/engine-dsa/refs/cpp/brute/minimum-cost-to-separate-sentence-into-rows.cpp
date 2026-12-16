static const long long SEP_INF = LLONG_MAX / 4;

static long long cutRows(vector<int>& lens, int k, int i) {
    long long best = SEP_INF;
    long long len = -1;
    for (int j = i; j < (int)lens.size(); j++) {
        len += lens[j] + 1;
        if (len > k) break;
        if (j == (int)lens.size() - 1) return 0;
        long long sub = cutRows(lens, k, j + 1);
        if (sub < SEP_INF) best = min(best, (k - len) * (k - len) + sub);
    }
    return best;
}

int solve(string& sentence, int k) {
    vector<int> lens;
    int cur = 0;
    for (char ch : sentence) {
        if (ch == ' ') {
            lens.push_back(cur);
            cur = 0;
        } else {
            cur++;
        }
    }
    lens.push_back(cur);
    return (int)cutRows(lens, k, 0);
}
