int solve(vector<string>& words) {
    unordered_map<int, int> seen;
    long long count = 0;
    for (auto& w : words) {
        int mask = 0;
        for (char ch : w) mask ^= 1 << (ch - 'a');
        auto it = seen.find(mask);
        if (it != seen.end()) count += it->second;
        for (int b = 0; b < 26; b++) {
            auto jt = seen.find(mask ^ (1 << b));
            if (jt != seen.end()) count += jt->second;
        }
        seen[mask]++;
    }
    return (int)count;
}
