int solve(vector<int>& arrival, vector<int>& departure) {
    vector<int> arr = arrival, dep = departure;
    sort(arr.begin(), arr.end());
    sort(dep.begin(), dep.end());
    int i = 0, j = 0, on = 0, most = 0;
    while (i < (int)arr.size()) {
        if (arr[i] <= dep[j]) {
            on++;
            most = max(most, on);
            i++;
        } else {
            on--;
            j++;
        }
    }
    return most;
}
