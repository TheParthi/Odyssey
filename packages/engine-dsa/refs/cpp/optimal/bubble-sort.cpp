vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    for (int end = (int)a.size() - 1; end > 0; end--) {
        bool swapped = false;
        for (int k = 0; k < end; k++) {
            if (a[k] > a[k + 1]) {
                swap(a[k], a[k + 1]);
                swapped = true;
            }
        }
        if (!swapped) break;
    }
    return a;
}
