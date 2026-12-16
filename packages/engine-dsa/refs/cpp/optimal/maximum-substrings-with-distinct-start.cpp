int solve(string& s) {
    unordered_set<char> starts;
    for (char c : s) starts.insert(c);
    return starts.size();
}
