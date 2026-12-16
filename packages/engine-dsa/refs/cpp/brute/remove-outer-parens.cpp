string solve(string& s) {
    vector<string> pieces;
    int start = 0, bal = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        bal += s[i] == '(' ? 1 : -1;
        if (bal == 0) {
            pieces.push_back(s.substr(start, i + 1 - start));
            start = i + 1;
        }
    }
    string out;
    for (auto& p : pieces) out += p.substr(1, p.size() - 2);
    return out;
}
