vector<int> solve(int k, vector<int>& nums, vector<int>& adds) {
    priority_queue<int, vector<int>, greater<int>> heap;
    for (int x : nums) {
        heap.push(x);
        if ((int)heap.size() > k) heap.pop();
    }
    vector<int> out;
    for (int x : adds) {
        heap.push(x);
        if ((int)heap.size() > k) heap.pop();
        out.push_back(heap.top());
    }
    return out;
}
