string solve(vector<string>& strs) {
    string best;
    int n = strs.size();
    for (int mask = 0; mask < (1 << n); mask++) {
        string loop;
        for (int k = 0; k < n; k++) {
            if ((mask >> k) & 1) loop += string(strs[k].rbegin(), strs[k].rend());
            else loop += strs[k];
        }
        for (int cut = 0; cut < (int)loop.size(); cut++) {
            string cand = loop.substr(cut) + loop.substr(0, cut);
            if (cand > best) best = cand;
        }
    }
    return best;
}
