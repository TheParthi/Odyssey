vector<int> solve(vector<int>& cells, int n) {
    int state = 0;
    for (int b : cells) state = state * 2 + b;
    unordered_map<int, int> seen;
    int day = 0;
    while (day < n) {
        auto it = seen.find(state);
        if (it != seen.end()) {
            int period = day - it->second;
            day = n - ((n - day) % period);
            seen.clear();
            continue;
        }
        seen[state] = day;
        state = ~((state << 1) ^ (state >> 1)) & 126;
        day++;
    }
    vector<int> out(8);
    for (int i = 0; i < 8; i++) out[i] = (state >> (7 - i)) & 1;
    return out;
}
