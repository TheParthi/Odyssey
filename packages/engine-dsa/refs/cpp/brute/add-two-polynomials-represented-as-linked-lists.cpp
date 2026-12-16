vector<vector<int>> solve(vector<vector<int>>& terms1, vector<vector<int>>& terms2) {
    map<int, long long> sum;
    for (vector<int>& t : terms1) sum[t[1]] += t[0];
    for (vector<int>& t : terms2) sum[t[1]] += t[0];
    vector<int> powers;
    for (auto& e : sum) powers.push_back(e.first);
    sort(powers.begin(), powers.end(), greater<int>());
    vector<vector<int>> out;
    for (int p : powers) {
        if (sum[p] != 0) out.push_back({(int)sum[p], p});
    }
    return out;
}
