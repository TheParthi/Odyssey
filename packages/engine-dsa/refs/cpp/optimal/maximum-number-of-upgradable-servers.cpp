vector<int> solve(vector<int>& count, vector<int>& upgrade, vector<int>& sell, vector<int>& money) {
    vector<int> ans;
    for (size_t i = 0; i < count.size(); i++) {
        long long budget = money[i] + (long long)count[i] * sell[i];
        long long x = budget / ((long long)upgrade[i] + sell[i]);
        ans.push_back((int)min((long long)count[i], x));
    }
    return ans;
}
