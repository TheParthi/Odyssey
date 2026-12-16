bool solve(string& s, string& goal) {
    if (s.size() != goal.size()) return false;
    for (size_t k = 0; k < s.size(); k++)
        if (s.substr(k) + s.substr(0, k) == goal) return true;
    return false;
}
