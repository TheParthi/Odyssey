static bool chainPred(const string& a, const string& b) {
    if (a.size() + 1 != b.size()) return false;
    for (size_t k = 0; k < b.size(); k++) if (b.substr(0, k) + b.substr(k + 1) == a) return true;
    return false;
}

static int chainLen(const vector<string>& words, int i) {
    int best = 1;
    for (int j = 0; j < (int)words.size(); j++) if (chainPred(words[j], words[i])) best = max(best, 1 + chainLen(words, j));
    return best;
}

int solve(vector<string>& words) {
    int ans = 0;
    for (int i = 0; i < (int)words.size(); i++) ans = max(ans, chainLen(words, i));
    return ans;
}
