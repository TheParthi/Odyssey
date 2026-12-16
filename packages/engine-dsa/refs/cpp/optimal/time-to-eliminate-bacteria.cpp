int solve(vector<int>& timeReq, int splitTime) {
    priority_queue<int, vector<int>, greater<int>> heap(timeReq.begin(), timeReq.end());
    while (heap.size() > 1) {
        heap.pop();
        int slow = heap.top(); heap.pop();
        heap.push(slow + splitTime);
    }
    return heap.top();
}
