static int* dynamicArray(const vector<int>& input, int n) {
    int* arr = new int[n];
    for (int k = 0; k < n; k++) arr[k] = input[k];
    return arr;
}

string solve(vector<int>& nums) {
    int n = nums.size();
    int* ptr = dynamicArray(nums, n);
    string out;
    for (int k = 0; k < n; k++) {
        if (k > 0) out += ' ';
        out += to_string(ptr[k]);
    }
    delete[] ptr;
    return out;
}
