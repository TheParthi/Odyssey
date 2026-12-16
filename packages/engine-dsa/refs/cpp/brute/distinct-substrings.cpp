int solve(string& s) {
    unordered_set<string> seen;
    seen.insert("");
    for (size_t i = 0; i < s.size(); i++)
        for (size_t j = i + 1; j <= s.size(); j++) seen.insert(s.substr(i, j - i));
    return seen.size();
}
