vector<vector<int>> solve(vector<int>& arr, vector<int>& queries) {
    vector<vector<int>> out;
    for (int target : queries) {
        int index = -1, bin = 0, low = 0, high = (int)arr.size() - 1;
        while (low <= high) {
            bin++;
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) { index = mid; break; }
            else if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        int seq = index == -1 ? (int)arr.size() : index + 1;
        out.push_back({index, seq, bin});
    }
    return out;
}
