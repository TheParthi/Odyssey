struct BruteMRUQueue {
    vector<int> items;
    BruteMRUQueue(int n) { for (int i = 1; i <= n; i++) items.push_back(i); }
    int fetch(int k) {
        int value = items[k - 1];
        for (int i = k - 1; i + 1 < (int)items.size(); i++) items[i] = items[i + 1];
        items[items.size() - 1] = value;
        return value;
    }
};

vector<int> solve(int n, vector<int>& fetches) {
    BruteMRUQueue queue(n);
    vector<int> results;
    for (int k : fetches) results.push_back(queue.fetch(k));
    return results;
}
