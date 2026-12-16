static void bubblePass(vector<int>& a, int end) {
    if (end <= 0) return;
    for (int k = 0; k < end; k++)
        if (a[k] > a[k + 1]) swap(a[k], a[k + 1]);
    bubblePass(a, end - 1);
}

vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    bubblePass(a, (int)a.size() - 1);
    return a;
}
