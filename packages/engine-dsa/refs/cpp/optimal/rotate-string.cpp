bool solve(string& s, string& goal) {
    return s.size() == goal.size() && (s + s).find(goal) != string::npos;
}
