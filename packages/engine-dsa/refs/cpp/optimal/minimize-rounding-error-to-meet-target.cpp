string solve(vector<string>& prices, int target) {
    vector<int> fracs;
    long long low = 0;
    for (auto& p : prices) {
        long long milli = llround(stod(p) * 1000);
        long long q = milli / 1000, r = milli % 1000;
        if (r < 0) { r += 1000; q--; }
        low += q;
        if (r != 0) fracs.push_back((int)r);
    }
    if (target < low || target > low + (long long)fracs.size()) return "-1";
    long long ups = target - low, error = 0;
    sort(fracs.rbegin(), fracs.rend());
    for (long long i = 0; i < (long long)fracs.size(); i++) error += i < ups ? 1000 - fracs[i] : fracs[i];
    char buf[64];
    snprintf(buf, sizeof buf, "%lld.%03lld", error / 1000, error % 1000);
    return buf;
}
