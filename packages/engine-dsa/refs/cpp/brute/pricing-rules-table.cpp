int solve(vector<Item>& items) {
    long long total = 0;
    for (auto& item : items) {
        long long cost;
        long long pq = (long long)item.price * item.qty;
        if (item.rule == "regular") cost = pq;
        else if (item.rule == "half") cost = pq / 2;
        else if (item.rule == "bogo") cost = (long long)item.price * ((item.qty + 1) / 2);
        else cost = item.qty >= 10 ? pq * 9 / 10 : pq;
        total += cost;
    }
    return (int)total;
}
