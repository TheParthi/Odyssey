int solve(vector<int>& arr) {
    int top = *max_element(arr.begin(), arr.end());
    vector<long long> pts(top + 1, 0);
    for (int x : arr) pts[x] += x;
    long long prev = 0, cur = 0;
    for (int v = 1; v <= top; v++) { long long next = max(cur, prev + pts[v]); prev = cur; cur = next; }
    return (int)cur;
}
