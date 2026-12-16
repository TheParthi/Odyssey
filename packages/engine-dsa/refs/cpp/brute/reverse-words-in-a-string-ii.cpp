vector<string> solve(vector<string>& s) {
    vector<string> words;
    string cur;
    for (const string& c : s) {
        if (c == " ") {
            words.push_back(cur);
            cur.clear();
        } else {
            cur += c;
        }
    }
    words.push_back(cur);
    size_t pos = 0;
    for (int w = (int)words.size() - 1; w >= 0; w--) {
        for (char ch : words[w]) {
            s[pos] = string(1, ch);
            pos++;
        }
        if (w > 0) {
            s[pos] = " ";
            pos++;
        }
    }
    return s;
}
