int solve(vector<int>& arr, int k) {
    int found = -1;
    for (int i = 0; i < (int)arr.size(); i++) {
        if (arr[i] == k && found == -1) found = i;
    }
    return found;
}
