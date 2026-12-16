string solve(string& s) {
    vector<string> words;
    string cur;
    string t = s + " ";
    for (char ch : t) {
        if (ch != ' ') cur += ch;
        else if (!cur.empty()) {
            words.push_back(cur);
            cur.clear();
        }
    }
    string out;
    for (int k = (int)words.size() - 1; k >= 0; k--) {
        if (!out.empty()) out += ' ';
        out += words[k];
    }
    return out;
}
