static int goRQB(vector<int>& a, vector<int>& q, int lo, int hi, int k) {
    if (k == (int)q.size() || lo > hi) return k;
    int left = goRQB(a, q, lo + 1, hi, a[lo] >= q[k] ? k + 1 : k);
    int right = goRQB(a, q, lo, hi - 1, a[hi] >= q[k] ? k + 1 : k);
    return max(left, right);
}

int solve(vector<int>& nums, vector<int>& queries) { return goRQB(nums, queries, 0, (int)nums.size() - 1, 0); }
