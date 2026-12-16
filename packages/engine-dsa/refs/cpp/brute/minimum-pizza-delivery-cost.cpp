vector<int> solve(vector<int>& price, vector<vector<int>>& queries) {
    vector<int> p = price;
    int n = p.size();
    vector<int> out;
    for (auto& q : queries) {
        if (q[0] == 1) {
            p[q[1] - 1] = q[2];
        } else {
            int best = INT_MAX;
            for (int a = 1; a <= n; a++) best = min(best, p[a - 1] + abs(a - q[1]));
            out.push_back(best);
        }
    }
    return out;
}
