double solve(vector<int>& arr) {
    int n = arr.size(), keep = n / 2 + 1;
    priority_queue<int> heap;
    for (int v : arr) {
        if ((int)heap.size() < keep) heap.push(v);
        else if (v < heap.top()) { heap.pop(); heap.push(v); }
    }
    int a = heap.top(); heap.pop();
    if (n % 2 == 1) return a;
    return ((double)a + heap.top()) / 2;
}
