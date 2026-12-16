int solve(vector<int>& nums) {
    vector<int> tails;
    for (int x : nums) {
        int lo = 0, hi = tails.size();
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (tails[mid] < x) hi = mid; else lo = mid + 1;
        }
        if (lo == (int)tails.size()) tails.push_back(x); else tails[lo] = x;
    }
    return tails.size();
}
