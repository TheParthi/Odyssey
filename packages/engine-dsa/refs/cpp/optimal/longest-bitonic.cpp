static vector<int> lisEnding(const vector<int>& a) {
    vector<int> tails, out;
    for (int x : a) {
        int lo = lower_bound(tails.begin(), tails.end(), x) - tails.begin();
        if (lo == (int)tails.size()) tails.push_back(x);
        else tails[lo] = x;
        out.push_back(lo + 1);
    }
    return out;
}

int solve(vector<int>& arr) {
    vector<int> inc = lisEnding(arr);
    vector<int> rev(arr.rbegin(), arr.rend());
    vector<int> dec = lisEnding(rev);
    reverse(dec.begin(), dec.end());
    int best = 0;
    for (size_t i = 0; i < arr.size(); i++) best = max(best, inc[i] + dec[i] - 1);
    return best;
}
