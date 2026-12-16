vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    int i = 0;
    while (i + 1 < (int)a.size()) {
        if (a[i] == a[i + 1]) {
            a[i] = a[i] * 2;
            a.erase(a.begin() + i + 1);
            i = 0;
        } else {
            i++;
        }
    }
    return a;
}
