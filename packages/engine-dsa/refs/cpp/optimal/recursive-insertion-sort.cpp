static void insertFrom(vector<int>& a, int i) {
    if (i >= (int)a.size()) return;
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
        a[j + 1] = a[j];
        j--;
    }
    a[j + 1] = key;
    insertFrom(a, i + 1);
}

vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    insertFrom(a, 1);
    return a;
}
