int solve(string& s) {
    int total = 0;
    bool odd = false;
    vector<char> seen;
    for (char ch : s) {
        if (find(seen.begin(), seen.end(), ch) != seen.end()) continue;
        seen.push_back(ch);
        int times = 0;
        for (char other : s) {
            if (other == ch) times++;
        }
        total += times - times % 2;
        if (times % 2 == 1) odd = true;
    }
    if (odd) total++;
    return total;
}
