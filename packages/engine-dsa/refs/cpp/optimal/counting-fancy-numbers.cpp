static bool fancyIsGood(long long num) {
    string text = to_string(num);
    bool up = true, down = true;
    for (size_t i = 1; i < text.size(); i++) {
        if (text[i] <= text[i - 1]) up = false;
        if (text[i] >= text[i - 1]) down = false;
    }
    return up || down;
}
static long long fancyGoodSumsUpTo(long long x) {
    map<int, long long> freeM;
    int tight = 0;
    for (char ch : to_string(x)) {
        int dx = ch - '0';
        map<int, long long> next;
        for (auto& [s, c] : freeM)
            for (int d = 0; d <= 9; d++) next[s + d] += c;
        for (int d = 0; d < dx; d++) next[tight + d] += 1;
        freeM = next;
        tight += dx;
    }
    freeM[tight] += 1;
    long long total = 0;
    for (auto& [s, c] : freeM) if (fancyIsGood(s)) total += c;
    return total;
}
int solve(int l, int r) {
    long long count = fancyGoodSumsUpTo(r) - fancyGoodSumsUpTo((long long)l - 1);
    vector<array<long long, 3>> st;
    for (int d = 1; d <= 9 && d <= r; d++) st.push_back({d, d, 0});
    while (!st.empty()) {
        auto [v, ds, dir] = st.back();
        st.pop_back();
        if (v >= l && !fancyIsGood(ds)) count++;
        long long last = v % 10;
        for (long long d = dir >= 0 ? last + 1 : 10; d <= 9 && v * 10 + d <= r; d++) st.push_back({v * 10 + d, ds + d, 1});
        for (long long d = 0; dir <= 0 && d < last && v * 10 + d <= r; d++) st.push_back({v * 10 + d, ds + d, -1});
    }
    return (int)count;
}
