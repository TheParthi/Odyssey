static void buildPalindrome(const string& num, const string& half, const string& mid,
                            vector<bool>& used, string& pick, string& best) {
    if (pick.size() == half.size()) {
        string left = pick;
        string rev(left.rbegin(), left.rend());
        string cand = left + mid + rev;
        if (cand > num && (best.empty() || cand < best)) best = cand;
        return;
    }
    for (size_t k = 0; k < half.size(); k++) {
        if (used[k]) continue;
        used[k] = true;
        pick.push_back(half[k]);
        buildPalindrome(num, half, mid, used, pick, best);
        pick.pop_back();
        used[k] = false;
    }
}

string solve(string& num) {
    size_t n = num.size();
    string half = num.substr(0, n / 2);
    string mid = n % 2 == 1 ? num.substr(n / 2, 1) : string();
    vector<bool> used(half.size(), false);
    string pick, best;
    buildPalindrome(num, half, mid, used, pick, best);
    return best;
}
