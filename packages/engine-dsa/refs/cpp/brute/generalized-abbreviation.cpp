vector<string> solve(string& word) {
    int n = word.size();
    vector<string> res;
    for (int mask = 0; mask < (1 << n); mask++) {
        string s;
        int run = 0;
        for (int j = 0; j < n; j++) {
            if ((mask >> j) & 1) run++;
            else { if (run > 0) s += to_string(run); s.push_back(word[j]); run = 0; }
        }
        if (run > 0) s += to_string(run);
        res.push_back(s);
    }
    sort(res.begin(), res.end());
    return res;
}
