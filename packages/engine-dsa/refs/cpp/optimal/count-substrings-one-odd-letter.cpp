int solve(string& s) {
    unordered_map<int, int> seen;
    seen[0] = 1;
    int mask = 0;
    long long count = 0;
    for (char ch : s) {
        mask ^= 1 << (ch - 'a');
        auto it = seen.find(mask);
        if (it != seen.end()) count += it->second;
        for (int b = 0; b < 10; b++) {
            auto jt = seen.find(mask ^ (1 << b));
            if (jt != seen.end()) count += jt->second;
        }
        seen[mask]++;
    }
    return (int)count;
}
