vector<vector<int>> solve(vector<vector<int>>& items) {
    vector<int> ids;
    for (auto& e : items) if (find(ids.begin(), ids.end(), e[0]) == ids.end()) ids.push_back(e[0]);
    sort(ids.begin(), ids.end());
    vector<vector<int>> out;
    for (int id : ids) {
        vector<int> scores;
        for (auto& e : items) if (e[0] == id) scores.push_back(e[1]);
        sort(scores.begin(), scores.end(), greater<int>());
        long long sum = 0;
        for (int t = 0; t < 5; t++) sum += scores[t];
        long long avg = sum / 5;
        if (sum % 5 != 0 && sum < 0) avg--;
        out.push_back({id, (int)avg});
    }
    return out;
}
