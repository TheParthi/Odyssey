string solve(vector<int>& values) {
    vector<int> arr;
    for (int v : values) arr.push_back(v);
    int even = 0;
    int odd = 0;
    for (int j = 0; j + 1 < (int)arr.size(); j += 2) {
        if (arr[j] > arr[j + 1]) even++;
        else odd++;
    }
    if (even > odd) return "Even";
    if (odd > even) return "Odd";
    return "Tie";
}
