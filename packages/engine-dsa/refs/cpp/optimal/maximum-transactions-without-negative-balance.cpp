int solve(vector<int>& transactions) {
    priority_queue<int, vector<int>, greater<int>> heap;
    long long balance = 0;
    int count = 0;
    for (int t : transactions) {
        balance += t;
        count++;
        if (t < 0) heap.push(t);
        if (balance < 0) { balance -= heap.top(); heap.pop(); count--; }
    }
    return count;
}
