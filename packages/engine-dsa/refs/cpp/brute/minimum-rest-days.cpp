int fewestRest(const vector<int>& arr, size_t d, int last) {
    if (d == arr.size()) return 0;
    int best = 1 + fewestRest(arr, d + 1, 0);
    if ((arr[d] & 1) && last != 1) best = min(best, fewestRest(arr, d + 1, 1));
    if ((arr[d] & 2) && last != 2) best = min(best, fewestRest(arr, d + 1, 2));
    return best;
}

int solve(vector<int>& arr) {
    return fewestRest(arr, 0, 0);
}
