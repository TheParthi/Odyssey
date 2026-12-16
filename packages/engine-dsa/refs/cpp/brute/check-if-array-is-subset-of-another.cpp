bool solve(vector<int>& arr1, vector<int>& arr2) {
    vector<bool> used(arr2.size(), false);
    for (size_t i = 0; i < arr1.size(); i++) {
        int match = -1;
        for (size_t j = 0; j < arr2.size(); j++) {
            if (!used[j] && arr2[j] == arr1[i]) {
                match = j;
                break;
            }
        }
        if (match == -1) {
            return false;
        }
        used[match] = true;
    }
    return true;
}
