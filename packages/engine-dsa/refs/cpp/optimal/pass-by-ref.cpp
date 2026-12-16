vector<int> solve(vector<int>& arr) {
    int left = 0, right = (int)arr.size() - 1;
    while (left < right) {
        int held = arr[left];
        arr[left] = arr[right];
        arr[right] = held;
        left++;
        right--;
    }
    return arr;
}
