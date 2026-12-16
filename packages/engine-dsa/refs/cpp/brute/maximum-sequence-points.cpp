long long bestPts(const vector<long long>& pts, int v) {
    if (v <= 0) return 0;
    long long skip = bestPts(pts, v - 1);
    long long take = bestPts(pts, v - 2) + pts[v];
    return max(skip, take);
}

int solve(vector<int>& arr) {
    int top = *max_element(arr.begin(), arr.end());
    vector<long long> pts(top + 1, 0);
    for (int v : arr) pts[v] += v;
    return (int)bestPts(pts, top);
}
