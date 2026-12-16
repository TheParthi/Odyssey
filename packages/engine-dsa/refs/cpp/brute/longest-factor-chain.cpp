int chainLength(int x) {
    int len = 0;
    while (x > 2) {
        int count = 0;
        for (long long d = 1; d * d <= x; d++) if (x % d == 0) count += d * d == x ? 1 : 2;
        x = count;
        len++;
    }
    return len;
}

vector<int> solve(vector<int>& nums, vector<Query>& queries) {
    vector<pair<int, int>> items;
    for (int v : nums) items.push_back({chainLength(v), v});
    vector<int> out;
    for (auto& q : queries) {
        if (q.op == "+") { items.push_back({chainLength(q.a1), q.a1}); continue; }
        int best = 0;
        for (int i = 1; i < (int)items.size(); i++) {
            if (items[i].first > items[best].first || (items[i].first == items[best].first && items[i].second < items[best].second)) best = i;
        }
        if (q.op == "?") out.push_back(items[best].second);
        else items.erase(items.begin() + best);
    }
    return out;
}
