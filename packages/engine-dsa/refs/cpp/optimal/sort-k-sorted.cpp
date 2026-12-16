vector<int> solve(vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> heap;
    vector<int> out;
    for (int x : nums) {
        heap.push(x);
        if ((int)heap.size() > k) { out.push_back(heap.top()); heap.pop(); }
    }
    while (!heap.empty()) { out.push_back(heap.top()); heap.pop(); }
    return out;
}
