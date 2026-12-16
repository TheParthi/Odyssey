static void palPartGo(const string& s, int start, vector<string>& parts, vector<vector<string>>& out) {
    if (start == (int)s.size()) { out.push_back(parts); return; }
    for (int end = start + 1; end <= (int)s.size(); end++) {
        string piece = s.substr(start, end - start);
        if (piece != string(piece.rbegin(), piece.rend())) continue;
        parts.push_back(piece);
        palPartGo(s, end, parts, out);
        parts.pop_back();
    }
}

vector<vector<string>> solve(string& s) {
    vector<vector<string>> out;
    vector<string> parts;
    palPartGo(s, 0, parts, out);
    return out;
}
