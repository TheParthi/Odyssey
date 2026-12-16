string solve(vector<string>& words) {
    string best = "";
    for (auto& w : words) {
        bool ok = true;
        for (size_t len = 1; len < w.size() && ok; len++) ok = find(words.begin(), words.end(), w.substr(0, len)) != words.end();
        if (!ok) continue;
        if (w.size() > best.size() || (w.size() == best.size() && w < best)) best = w;
    }
    return best.empty() ? "None" : best;
}
