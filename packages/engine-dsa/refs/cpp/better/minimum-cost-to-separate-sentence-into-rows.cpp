static const long long SEP_INF = LLONG_MAX / 4;

static long long cutMemo(vector<int>& lens, int k, vector<long long>& memo, int i) {
    if (memo[i] != -1) return memo[i];
    long long best = SEP_INF;
    long long len = -1;
    for (int j = i; j < (int)lens.size(); j++) {
        len += lens[j] + 1;
        if (len > k) break;
        if (j == (int)lens.size() - 1) {
            best = 0;
            break;
        }
        long long sub = cutMemo(lens, k, memo, j + 1);
        if (sub < SEP_INF) best = min(best, (k - len) * (k - len) + sub);
    }
    memo[i] = best;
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
    vector<long long> memo(lens.size(), -1);
    return (int)cutMemo(lens, k, memo, 0);
}
