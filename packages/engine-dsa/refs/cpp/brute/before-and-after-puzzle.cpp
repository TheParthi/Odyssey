static vector<string> splitWords(const string& s) {
    vector<string> words;
    string cur;
    for (char ch : s) {
        if (ch == ' ') {
            words.push_back(cur);
            cur.clear();
        } else {
            cur += ch;
        }
    }
    words.push_back(cur);
    return words;
}

vector<string> solve(vector<string>& phrases) {
    set<string> found;
    int n = phrases.size();
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            vector<string> a = splitWords(phrases[i]);
            vector<string> b = splitWords(phrases[j]);
            if (i != j && a.back() == b[0]) {
                string joined = phrases[i];
                for (size_t k = 1; k < b.size(); k++) {
                    joined += ' ';
                    joined += b[k];
                }
                found.insert(joined);
            }
        }
    }
    return vector<string>(found.begin(), found.end());
}
