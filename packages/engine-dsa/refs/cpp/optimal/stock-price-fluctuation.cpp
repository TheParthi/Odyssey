vector<int> solve(vector<Op>& ops) {
    unordered_map<int, int> price;
    int latest = 0;
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> low;
    priority_queue<pair<int,int>> high;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "update") {
            int t = *o.a1, p = *o.a2;
            price[t] = p;
            latest = max(latest, t);
            low.push({p, t});
            high.push({p, t});
        } else if (o.op == "current") {
            out.push_back(price[latest]);
        } else if (o.op == "maximum") {
            while (high.top().first != price[high.top().second]) high.pop();
            out.push_back(high.top().first);
        } else {
            while (low.top().first != price[low.top().second]) low.pop();
            out.push_back(low.top().first);
        }
    }
    return out;
}
