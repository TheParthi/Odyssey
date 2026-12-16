int solve(vector<int>& nums, int k) {
    priority_queue<int> heap;
    for (int x : nums) {
        if ((int)heap.size() < k) heap.push(x);
        else if (x < heap.top()) {
            heap.pop();
            heap.push(x);
        }
    }
    return heap.top();
}
