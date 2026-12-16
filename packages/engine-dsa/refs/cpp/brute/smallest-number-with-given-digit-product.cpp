static void growSNB(long long rest, int low, string& pick, vector<string>& found) {
    if (rest == 1) { found.push_back(pick); return; }
    for (int d = low; d <= 9; d++) {
        if (rest % d == 0) { pick.push_back('0' + d); growSNB(rest / d, d, pick, found); pick.pop_back(); }
    }
}

string solve(int n) {
    if (n == 1) return "1";
    vector<string> found;
    string pick;
    growSNB(n, 2, pick, found);
    if (found.empty()) return "-1";
    string best = found[0];
    for (auto& s : found) if (s.size() < best.size() || (s.size() == best.size() && s < best)) best = s;
    return best;
}
