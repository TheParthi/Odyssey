vector<int> solve(vector<int>& count, vector<int>& upgrade, vector<int>& sell, vector<int>& money) {
    vector<int> ans;
    for (size_t i = 0; i < count.size(); i++) {
        int lo = 0;
        int hi = count[i];
        while (lo < hi) {
            int mid = lo + (hi - lo + 1) / 2;
            if ((long long) mid * upgrade[i] <= (long long) money[i] + (long long) (count[i] - mid) * sell[i]) {
                lo = mid;
            } else {
                hi = mid - 1;
            }
        }
        ans.push_back(lo);
    }
    return ans;
}
