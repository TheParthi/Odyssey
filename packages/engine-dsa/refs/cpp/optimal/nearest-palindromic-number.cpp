string solve(string& n) {
    int len = n.size();
    long long value = stoll(n);
    long long half = stoll(n.substr(0, (len + 1) / 2));
    vector<long long> cands;
    long long p = 1;
    for (int i = 0; i < len; i++) p *= 10;
    cands.push_back(p + 1);
    cands.push_back(p / 10 - 1);
    for (int delta = -1; delta <= 1; delta++) {
        string left = to_string(half + delta);
        string pref = left.substr(0, min((int)left.size(), len / 2));
        reverse(pref.begin(), pref.end());
        cands.push_back(stoll(left + pref));
    }
    long long best = -1;
    for (long long x : cands) {
        if (x != value && (best == -1 || llabs(x - value) < llabs(best - value)
                || (llabs(x - value) == llabs(best - value) && x < best))) best = x;
    }
    return to_string(best);
}
