vector<vector<int>> solve(vector<vector<int>>& buildings) {
    map<int, pair<long long, long long>> at;
    for (auto& b : buildings) {
        at[b[0]].first += b[2];
        at[b[0]].second += 1;
        at[b[1]].first -= b[2];
        at[b[1]].second -= 1;
    }
    vector<int> points;
    for (auto& kv : at) points.push_back(kv.first);
    vector<vector<int>> result;
    long long sum = 0, count = 0;
    for (size_t i = 0; i + 1 < points.size(); i++) {
        sum += at[points[i]].first;
        count += at[points[i]].second;
        if (count == 0) continue;
        int avg = (int)(sum / count);
        if (!result.empty() && result.back()[1] == points[i] && result.back()[2] == avg) result.back()[1] = points[i + 1];
        else result.push_back({points[i], points[i + 1], avg});
    }
    return result;
}
