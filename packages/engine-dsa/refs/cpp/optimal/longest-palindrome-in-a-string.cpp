int solve(string& s) {
    unordered_set<char> unpaired;
    int total = 0;
    for (char ch : s) {
        if (unpaired.count(ch)) {
            unpaired.erase(ch);
            total += 2;
        } else {
            unpaired.insert(ch);
        }
    }
    if (!unpaired.empty()) total++;
    return total;
}
