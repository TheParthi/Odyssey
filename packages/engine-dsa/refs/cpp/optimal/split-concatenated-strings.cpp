string solve(vector<string>& strs) {
    int n = strs.size();
    vector<string> big(n);
    for (int i = 0; i < n; i++) {
        string r(strs[i].rbegin(), strs[i].rend());
        big[i] = r > strs[i] ? r : strs[i];
    }
    string best;
    for (int i = 0; i < n; i++) {
        string rest;
        for (int k = i + 1; k < n; k++) rest += big[k];
        for (int k = 0; k < i; k++) rest += big[k];
        string rev(big[i].rbegin(), big[i].rend());
        for (const string& piece : {big[i], rev}) {
            for (int j = 0; j < (int)piece.size(); j++) {
                string cand = piece.substr(j) + rest + piece.substr(0, j);
                if (cand > best) best = cand;
            }
        }
    }
    return best;
}
