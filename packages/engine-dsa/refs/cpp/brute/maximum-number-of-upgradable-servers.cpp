vector<int> solve(vector<int>& count, vector<int>& upgrade, vector<int>& sell, vector<int>& money) {
    vector<int> ans;
    for (size_t i = 0; i < count.size(); i++) {
        int x = count[i];
        while (x > 0 && (long long) x * upgrade[i] > (long long) money[i] + (long long) (count[i] - x) * sell[i]) {
            x--;
        }
        ans.push_back(x);
    }
    return ans;
}
