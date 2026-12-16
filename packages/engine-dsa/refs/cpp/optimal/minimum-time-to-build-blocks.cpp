int solve(vector<int>& blocks, int split) {
    priority_queue<int, vector<int>, greater<int>> heap(blocks.begin(), blocks.end());
    while (heap.size() > 1) {
        heap.pop();
        int b = heap.top(); heap.pop();
        heap.push(b + split);
    }
    return heap.top();
}
