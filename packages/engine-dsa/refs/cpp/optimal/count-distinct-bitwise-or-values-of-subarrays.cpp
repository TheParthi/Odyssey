int solve(vector<int>& arr) {
    unordered_set<int> all, ending;
    for (int x : arr) {
        unordered_set<int> next = {x};
        for (int v : ending) next.insert(v | x);
        for (int v : next) all.insert(v);
        ending = next;
    }
    return all.size();
}
