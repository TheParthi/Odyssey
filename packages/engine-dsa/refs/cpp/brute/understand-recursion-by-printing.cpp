static vector<string> traceCalls(int k) {
    if (k == 0) return {"enter 0", "exit 0"};
    vector<string> inner = traceCalls(k - 1);
    vector<string> fresh;
    fresh.push_back("enter " + to_string(k));
    fresh.insert(fresh.end(), inner.begin(), inner.end());
    fresh.push_back("exit " + to_string(k));
    return fresh;
}

vector<string> solve(int n) {
    return traceCalls(n);
}
