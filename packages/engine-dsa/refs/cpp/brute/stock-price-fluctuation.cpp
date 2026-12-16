class StockPrice {
    unordered_map<int, int> price;
    int latest = 0;

public:
    void update(int timestamp, int p) {
        price[timestamp] = p;
        latest = max(latest, timestamp);
    }

    int current() { return price[latest]; }

    int maximum() {
        int best = 0;
        for (auto& [t, p] : price) best = max(best, p);
        return best;
    }

    int minimum() {
        int best = INT_MAX;
        for (auto& [t, p] : price) best = min(best, p);
        return best;
    }
};

vector<int> solve(vector<Op>& ops) {
    StockPrice sp;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "update") sp.update(*o.a1, *o.a2);
        else if (o.op == "current") out.push_back(sp.current());
        else if (o.op == "maximum") out.push_back(sp.maximum());
        else out.push_back(sp.minimum());
    }
    return out;
}
