vector<int> solve(string& s) {
    vector<int> good;
    for (int i = 0; i < (int)s.size(); i++) {
        string t = to_string(i);
        int start = i - (int)t.size() + 1;
        if (start >= 0 && s.compare(start, t.size(), t) == 0) good.push_back(i);
    }
    return good;
}
