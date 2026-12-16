static int stickerGo(vector<string>& stickers, const string& need) {
    const int INF = INT_MAX / 2;
    if (need.empty()) return 0;
    int best = INF;
    for (const string& st : stickers) {
        if (st.find(need[0]) == string::npos) continue;
        string rest = need;
        for (char ch : st) {
            size_t at = rest.find(ch);
            if (at != string::npos) rest.erase(at, 1);
        }
        int sub = stickerGo(stickers, rest);
        if (sub + 1 < best) best = sub + 1;
    }
    return best;
}

int solve(vector<string>& stickers, string& target) {
    string sorted = target;
    sort(sorted.begin(), sorted.end());
    int total = stickerGo(stickers, sorted);
    return total >= INT_MAX / 2 ? -1 : total;
}
