int solve(vector<int>& arr) {
    set<int> seen;
    for (size_t i = 0; i < arr.size(); i++) {
        int cur = 0;
        for (size_t j = i; j < arr.size(); j++) { cur |= arr[j]; seen.insert(cur); }
    }
    return seen.size();
}
