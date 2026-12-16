int solve(vector<Item>& items) {
    int sum = 0;
    for (auto& it : items) {
        int full = it.price * it.qty;
        if (it.rule == "regular") sum += full;
        else if (it.rule == "half") sum += full / 2;
        else if (it.rule == "bogo") sum += it.price * ((it.qty + 1) / 2);
        else sum += it.qty >= 10 ? full * 9 / 10 : full;
    }
    return sum;
}
