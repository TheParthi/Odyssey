string solve(string& time) {
    set<char> ds;
    for (char ch : time) if (ch != ':') ds.insert(ch);
    int start = stoi(time.substr(0, 2)) * 60 + stoi(time.substr(3));
    string best = time;
    int bestGap = 1440;
    for (char a : ds) for (char b : ds) for (char c : ds) for (char d : ds) {
        int h = (a - '0') * 10 + (b - '0'), m = (c - '0') * 10 + (d - '0');
        if (h >= 24 || m >= 60) continue;
        int gap = (h * 60 + m - start + 1440) % 1440;
        if (gap > 0 && gap < bestGap) { bestGap = gap; best = string() + a + b + ':' + c + d; }
    }
    return best;
}
