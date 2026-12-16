bool solve(string& s) {
    unordered_set<char> open;
    for (char c : s) {
        if (open.count(c)) open.erase(c);
        else open.insert(c);
    }
    return open.size() <= 1;
}
