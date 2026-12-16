vector<double> solve(vector<int>& arr) {
    priority_queue<int> low;
    priority_queue<int, vector<int>, greater<int>> high;
    vector<double> out;
    for (int x : arr) {
        if (low.empty() || x <= low.top()) low.push(x); else high.push(x);
        if (low.size() > high.size() + 1) { high.push(low.top()); low.pop(); }
        else if (high.size() > low.size()) { low.push(high.top()); high.pop(); }
        out.push_back(low.size() > high.size() ? (double)low.top() : ((double)low.top() + high.top()) / 2);
    }
    return out;
}
