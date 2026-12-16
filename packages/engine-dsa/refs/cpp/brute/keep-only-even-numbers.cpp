vector<int> solve(vector<int>& nums) {
    vector<int> arr = nums;
    size_t i = 0;
    while (i < arr.size()) {
        if (arr[i] % 2 != 0) arr.erase(arr.begin() + i);
        else i++;
    }
    return arr;
}
